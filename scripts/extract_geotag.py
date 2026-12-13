import fitz
import json
import math
import os
import re

CHRONICLE_MONTHS = {
    "FEBRUARY.pdf": ("February", 2),
    "MARCH.pdf": ("March", 3),
    "APRIL.pdf": ("April", 4),
    "MAY.pdf": ("May", 5),
    "JUNE.pdf": ("June", 6),
    "JULY.pdf": ("July", 7),
    "AUGUST.pdf": ("August", 8),
    "SEPTEMBER.pdf": ("September", 9),
    "OCTOBER.pdf": ("October", 10),
    "NOV.pdf": ("November", 11),
    "DECEMBER.pdf": ("December", 12),
}

PD_MD_PATH = r"C:\Users\nathb\Desktop\pd\summary_one_liners_monthwise_2026.md"

MONTH_NUM_MAP = {
    "January": 1, "February": 2, "March": 3, "April": 4,
    "May": 5, "June": 6, "July": 7, "August": 8,
    "September": 9, "October": 10, "November": 11, "December": 12,
}

# 1. Exact Indian Cities / Landmarks / Parks / Institutes
INDIA_PLACES = [
    (r"\bRadhanagar Beach\b|\bSwaraj Dweep\b|\bHavelock\b", "Swaraj Dweep (Radhanagar Beach)", "Andaman and Nicobar Islands", 11.9845, 92.9508),
    (r"\bAPJ Abdul Kalam Island\b|\bAbdul Kalam Island\b|\bWheeler Island\b", "Dr. APJ Abdul Kalam Island", "Odisha", 20.7580, 87.0853),
    (r"\bChandipur\b", "Chandipur", "Odisha", 21.4660, 87.0149),
    (r"\bParadip\b", "Paradip Port", "Odisha", 20.2644, 86.6746),
    (r"\bChandrabhaga Beach\b|\bKonark\b", "Konark (Chandrabhaga Beach)", "Odisha", 19.8876, 86.1135),
    (r"\bSunapur\b|\bPuri\b", "Puri / Sunapur", "Odisha", 19.8135, 85.8312),
    (r"\bGopalpur\b", "Gopalpur", "Odisha", 19.2647, 84.9060),
    (r"\bKalinga Nagar\b", "Kalinga Nagar, Jajpur", "Odisha", 20.9740, 86.0360),
    (r"\bNaraj\b|\bOdisha Silicon Valley\b", "Naraj, Cuttack", "Odisha", 20.4712, 85.7745),
    (r"\bBali Yatra\b|\bBali Jatra\b|\bCuttack\b", "Cuttack", "Odisha", 20.4625, 85.8830),
    (r"\bRourkela\b", "Rourkela", "Odisha", 22.2604, 84.8536),
    (r"\bSundargarh\b", "Sundargarh", "Odisha", 22.1167, 84.0306),
    (r"\bBhubaneswar\b", "Bhubaneswar", "Odisha", 20.2961, 85.8245),
    (r"\bKalpakkam\b|\bPFBR\b", "Kalpakkam", "Tamil Nadu", 12.5579, 80.1753),
    (r"\bV\.O\. Chidambaranar Port\b|\bThoothukudi\b", "Thoothukudi (VOC Port)", "Tamil Nadu", 8.7642, 78.1348),
    (r"\bAriyur Shola\b", "Ariyur Shola (Kolli Hills)", "Tamil Nadu", 11.2480, 78.3380),
    (r"\bKarur\b", "Karur", "Tamil Nadu", 10.9601, 78.0766),
    (r"\bSriharikota\b|\bSatish Dhawan Space Centre\b|\bVikram-I\b|\bGSLV-F17\b|\bLVM3-M5\b|\bLVM3-M6\b", "Sriharikota (SDSC)", "Andhra Pradesh", 13.7199, 80.2304),
    (r"\bPunnami Ghat\b|\bVijayawada\b", "Vijayawada", "Andhra Pradesh", 16.5062, 80.6480),
    (r"\bAmaravati\b", "Amaravati", "Andhra Pradesh", 16.5131, 80.5165),
    (r"\bVisakhapatnam\b|\bVizag\b|(?-i:\bSCoR\b)|\bMILAN 2026\b", "Visakhapatnam", "Andhra Pradesh", 17.6868, 83.2185),
    (r"\bTirumala\b|\bTirupati\b", "Tirumala / Tirupati", "Andhra Pradesh", 13.6833, 79.3472),
    (r"\bEastern Ghats\b.*Andhra Pradesh|Andhra Pradesh.*\bEastern Ghats\b|\bchittoorensis\b", "Chittoor / Eastern Ghats", "Andhra Pradesh", 13.2172, 79.1003),
    (r"\bYanam\b", "Yanam", "Puducherry", 16.7331, 82.2176),
    (r"\bBakloh\b", "Bakloh", "Himachal Pradesh", 32.4735, 75.9154),
    (r"\bKasauli\b", "Kasauli", "Himachal Pradesh", 30.8980, 76.9650),
    (r"\bSirmaur\b|\bTrans-Giri\b", "Sirmaur", "Himachal Pradesh", 30.5625, 77.2950),
    (r"\bShimla\b", "Shimla", "Himachal Pradesh", 31.1048, 77.1734),
    (r"\bDharamshala\b", "Dharamshala", "Himachal Pradesh", 32.2190, 76.3234),
    (r"\bGulmarg\b", "Gulmarg", "Jammu and Kashmir", 34.0484, 74.3805),
    (r"\bPahalgam\b", "Pahalgam", "Jammu and Kashmir", 34.0161, 75.3150),
    (r"\bSawalkote\b", "Sawalkote (Ramban)", "Jammu and Kashmir", 33.2080, 75.1400),
    (r"\bAnantnag\b", "Anantnag", "Jammu and Kashmir", 33.7311, 75.1487),
    (r"\bSrinagar\b", "Srinagar", "Jammu and Kashmir", 34.0837, 74.7973),
    (r"\bJammu\b(?!\s+and\s+Kashmir|\s*&\s*Kashmir)", "Jammu", "Jammu and Kashmir", 32.7266, 74.8570),
    (r"\bZoji La\b", "Zoji La", "Ladakh", 34.2833, 75.4667),
    (r"\bPuga Valley\b", "Puga Valley", "Ladakh", 33.2220, 78.3200),
    (r"\bHanle\b|\bMerak\b", "Hanle / Merak", "Ladakh", 32.7794, 78.9642),
    (r"\bLeh\b", "Leh", "Ladakh", 34.1526, 77.5771),
    (r"\bChungthang\b|\bLachen\b|\bTaram Chu\b|\bNorth Sikkim\b", "Chungthang–Lachen, North Sikkim", "Sikkim", 27.6042, 88.6458),
    (r"\bGangtok\b", "Gangtok", "Sikkim", 27.3314, 88.6138),
    (r"\bDholavira\b", "Dholavira, Kutch", "Gujarat", 23.8886, 70.2121),
    (r"\bChhari Dhand\b|\bKutch\b", "Chhari Dhand, Kutch", "Gujarat", 23.5950, 69.3150),
    (r"\bDholera\b", "Dholera", "Gujarat", 22.2480, 72.1950),
    (r"\bSanand\b", "Sanand", "Gujarat", 22.9920, 72.3810),
    (r"\bSomnath\b", "Somnath", "Gujarat", 20.8880, 70.4012),
    (r"\bGir National Park\b|\bGreater Gir\b|\bGir lion\b", "Gir National Park", "Gujarat", 21.1243, 70.8242),
    (r"\bStatue of Unity\b|\bKevadia\b|\bEkta Nagar\b", "Ekta Nagar (Statue of Unity)", "Gujarat", 21.8380, 73.7191),
    (r"\bGIFT City\b|\bGujarat International Finance Tec-City\b|\bRashtriya Raksha University\b|\bIIT Gandhinagar\b|\bGandhinagar\b", "Gandhinagar", "Gujarat", 23.2156, 72.6369),
    (r"\bSabarmati\b|\bIIM-A\b|\bAhmedabad\b", "Ahmedabad", "Gujarat", 23.0225, 72.5714),
    (r"\bSurat\b", "Surat", "Gujarat", 21.1702, 72.8311),
    (r"\bVadodara\b", "Vadodara", "Gujarat", 22.3072, 73.1812),
    (r"\bRajkot\b", "Rajkot", "Gujarat", 22.3039, 70.8022),
    (r"\bKuno National Park\b|\bKuno\b", "Kuno National Park", "Madhya Pradesh", 25.6780, 77.1200),
    (r"\bNauradehi\b|\bVeerangana Durgavati\b", "Nauradehi / Veerangana Durgavati", "Madhya Pradesh", 23.5400, 79.2300),
    (r"\bKanha\b", "Kanha Tiger Reserve", "Madhya Pradesh", 22.3345, 80.6115),
    (r"\bVaishya Tekri\b|\bUjjain\b", "Ujjain", "Madhya Pradesh", 23.1765, 75.7885),
    (r"\bIndore\b", "Indore", "Madhya Pradesh", 22.7196, 75.8577),
    (r"\bBhopal\b", "Bhopal", "Madhya Pradesh", 23.2599, 77.4126),
    (r"\bDhar\b", "Dhar", "Madhya Pradesh", 22.5937, 75.2977),
    (r"\bGwalior\b", "Gwalior", "Madhya Pradesh", 26.2183, 78.1828),
    (r"\bJabalpur\b", "Jabalpur", "Madhya Pradesh", 23.1815, 79.9864),
    (r"\bKopra Jalashay\b", "Kopra Jalashay, Bilaspur", "Chhattisgarh", 22.0797, 82.1409),
    (r"\bBastar\b", "Bastar", "Chhattisgarh", 19.0785, 82.0230),
    (r"\bRaipur\b", "Raipur", "Chhattisgarh", 21.2514, 81.6296),
    (r"\bRaimona National Park\b", "Raimona National Park", "Assam", 26.6667, 90.0000),
    (r"\bManas National Park\b", "Manas National Park", "Assam", 26.6594, 91.0011),
    (r"\bKaziranga\b", "Kaziranga National Park", "Assam", 26.5775, 93.1711),
    (r"\bBorjuli\b", "Borjuli Wetland, Sonitpur", "Assam", 26.7900, 92.7500),
    (r"\bRangpur–Sivasagar\b|\bSivasagar\b", "Sivasagar (Rangpur)", "Assam", 26.9821, 94.6425),
    (r"\bDoloo\b|\bSilchar\b", "Silchar (Doloo)", "Assam", 24.8333, 92.7789),
    (r"\bMoran\b|\bDibrugarh\b", "Dibrugarh", "Assam", 27.4728, 94.9120),
    (r"\bIIT Guwahati\b|\bIIT-G\b|\bGuwahati\b|\bNortheast Frontier Railway\b|(?-i:\bNFR\b)", "Guwahati", "Assam", 26.1445, 91.7362),
    (r"\bNational Waterways-2\b|\bNational Waterway-2\b|\bBrahmaputra\b", "Brahmaputra (NW-2), Assam", "Assam", 26.1850, 91.7300),
    (r"\bNamdapha\b", "Namdapha National Park", "Arunachal Pradesh", 27.4920, 96.3870),
    (r"\bGlaw Lake\b|\bKamlang Tiger Reserve\b", "Kamlang Tiger Reserve (Glaw Lake)", "Arunachal Pradesh", 27.7680, 96.4620),
    (r"\bTawang\b", "Tawang", "Arunachal Pradesh", 27.5861, 91.8594),
    (r"\bLohit River\b|\bKalai-II\b", "Lohit Basin (Anjaw)", "Arunachal Pradesh", 27.9300, 96.7900),
    (r"\bItanagar\b", "Itanagar", "Arunachal Pradesh", 27.0844, 93.6053),
    (r"\bKisama\b|\bHornbill Festival\b|\bKohima\b", "Kohima (Kisama)", "Nagaland", 25.6751, 94.1086),
    (r"\bImphal\b", "Imphal", "Manipur", 24.8170, 93.9368),
    (r"\bAizawl\b", "Aizawl", "Mizoram", 23.7271, 92.7176),
    (r"\bUmroi\b", "Umroi, Shillong", "Meghalaya", 25.7036, 91.9787),
    (r"\bShillong\b", "Shillong", "Meghalaya", 25.5788, 91.8933),
    (r"\bAgartala\b", "Agartala", "Tripura", 23.8315, 91.2868),
    (r"\bIIT Kharagpur\b|\bKharagpur\b", "Kharagpur (IIT KGP)", "West Bengal", 22.3460, 87.2320),
    (r"\bSundarbans\b", "Sundarbans", "West Bengal", 21.9497, 89.1833),
    (r"\bDankuni\b", "Dankuni", "West Bengal", 22.6710, 88.2930),
    (r"\bSiliguri\b|\bDarjeeling\b", "Darjeeling / Siliguri", "West Bengal", 26.7271, 88.3953),
    (r"\bKolkata\b|\bHowrah\b|\bEastern Railway\b|\bS\.N\. Bose\b|\bBose Institute\b|\bGRSE\b|\bIIM-C\b", "Kolkata", "West Bengal", 22.5726, 88.3639),
    (r"\bGogabeel\b", "Gogabeel Lake, Katihar", "Bihar", 25.5680, 87.6850),
    (r"\bPhulwaria Dam\b|\bNawada\b", "Nawada (Phulwaria Dam)", "Bihar", 24.8867, 85.5435),
    (r"\bMuzaffarpur\b", "Muzaffarpur", "Bihar", 26.1197, 85.3910),
    (r"\bNitish Setu\b|\bKachhi Dargah\b|\bBiharOne\b|\bPatna\b(?!\s+Bird)", "Patna", "Bihar", 25.5941, 85.1376),
    (r"\bGaya\b|\bBodh Gaya\b", "Bodh Gaya", "Bihar", 24.6961, 84.9869),
    (r"\bNalanda\b", "Nalanda", "Bihar", 25.1357, 85.4430),
    (r"\bWest Singhbhum\b", "West Singhbhum", "Jharkhand", 22.5620, 85.8060),
    (r"\bRanchi\b", "Ranchi", "Jharkhand", 23.3441, 85.3096),
    (r"\bJamshedpur\b", "Jamshedpur", "Jharkhand", 22.8046, 86.2029),
    (r"\bPatna Bird Sanctuary\b", "Patna Bird Sanctuary, Etah", "Uttar Pradesh", 27.4980, 78.7580),
    (r"\bShekha Jheel\b|\bAligarh\b", "Aligarh (Shekha Jheel)", "Uttar Pradesh", 27.8974, 78.0880),
    (r"\bParvati–Arga\b", "Parvati-Arga, Gonda", "Uttar Pradesh", 26.9350, 82.1650),
    (r"\bKumbhi\b", "Kumbhi (Lakhimpur Kheri)", "Uttar Pradesh", 27.9920, 80.3820),
    (r"\bSauj Jheel\b", "Sauj Jheel (Mainpuri)", "Uttar Pradesh", 27.0190, 79.1350),
    (r"\bBijnor\b", "Bijnor", "Uttar Pradesh", 29.3724, 78.1363),
    (r"\bSaharanpur\b", "Saharanpur", "Uttar Pradesh", 29.9680, 77.5510),
    (r"\bMeerut\b", "Meerut", "Uttar Pradesh", 28.9845, 77.7064),
    (r"\bLoni\b", "Loni (Ghaziabad)", "Uttar Pradesh", 28.7520, 77.2880),
    (r"\bGreater Noida\b", "Greater Noida", "Uttar Pradesh", 28.4744, 77.5040),
    (r"\bNoida\b", "Noida", "Uttar Pradesh", 28.5355, 77.3910),
    (r"\bSarnath\b", "Sarnath, Varanasi", "Uttar Pradesh", 25.3762, 83.0227),
    (r"\bVaranasi\b|\bKashi\b", "Varanasi", "Uttar Pradesh", 25.3176, 82.9739),
    (r"\bPrayagraj\b|\bAllahabad\b", "Prayagraj", "Uttar Pradesh", 25.4358, 81.8463),
    (r"\bAyodhya\b|\bDeepotsav\b|\bRam Mandir\b", "Ayodhya", "Uttar Pradesh", 26.7922, 82.1998),
    (r"\bLucknow\b|\bPrakriti Gyan Dham\b", "Lucknow", "Uttar Pradesh", 26.8467, 80.9462),
    (r"\bRaebareli\b", "Raebareli", "Uttar Pradesh", 26.2345, 81.2409),
    (r"\bKanpur\b|\bIIT Kanpur\b", "Kanpur", "Uttar Pradesh", 26.4499, 80.3319),
    (r"\bAgra\b", "Agra", "Uttar Pradesh", 27.1767, 78.0081),
    (r"\bMathura\b", "Mathura", "Uttar Pradesh", 27.4924, 77.6737),
    (r"\bGorakhpur\b", "Gorakhpur", "Uttar Pradesh", 26.7606, 83.3732),
    (r"\bKishau Dam\b", "Kishau Dam (Yamuna Basin)", "Uttarakhand", 30.6300, 77.7500),
    (r"\bARIES\b|\bNainital\b", "Nainital (ARIES)", "Uttarakhand", 29.3803, 79.4636),
    (r"\bDehradun\b", "Dehradun", "Uttarakhand", 30.3165, 78.0322),
    (r"\bHaridwar\b|\bRishikesh\b", "Haridwar–Rishikesh", "Uttarakhand", 29.9457, 78.1642),
    (r"\bSukhna Wetland\b|\bChandigarh\b", "Chandigarh", "Chandigarh", 30.7333, 76.7794),
    (r"\bMohali\b|\bINST Mohali\b", "Mohali", "Punjab", 30.7046, 76.7179),
    (r"\bAmritsar\b", "Amritsar", "Punjab", 31.6340, 74.8723),
    (r"\bLudhiana\b", "Ludhiana", "Punjab", 30.9010, 75.8573),
    (r"\bJalandhar\b", "Jalandhar", "Punjab", 31.3260, 75.5762),
    (r"\bJind\b|\bSonipat\b", "Jind–Sonipat", "Haryana", 29.1500, 76.7000),
    (r"\bGurugram\b|\bGurgaon\b", "Gurugram", "Haryana", 28.4595, 77.0266),
    (r"\bFaridabad\b", "Faridabad", "Haryana", 28.4089, 77.3178),
    (r"\bKurukshetra\b", "Kurukshetra", "Haryana", 29.9695, 76.8783),
    (r"\bSiliserh\b", "Siliserh Lake, Alwar", "Rajasthan", 27.5236, 76.5335),
    (r"\bAjmer\b", "Ajmer", "Rajasthan", 26.4499, 74.6399),
    (r"\bJodhpur\b", "Jodhpur (AFS)", "Rajasthan", 26.2389, 73.0243),
    (r"\bPratapgarh\b", "Pratapgarh", "Rajasthan", 24.0326, 74.7810),
    (r"\bJaipur\b", "Jaipur", "Rajasthan", 26.9124, 75.7873),
    (r"\bUdaipur\b", "Udaipur", "Rajasthan", 24.5854, 73.7125),
    (r"\bJaisalmer\b|\bPokhran\b", "Jaisalmer / Pokhran", "Rajasthan", 26.9157, 70.9083),
    (r"\bKota\b", "Kota", "Rajasthan", 25.2138, 75.8648),
    (r"\bBikaner\b", "Bikaner", "Rajasthan", 28.0229, 73.3119),
    (r"\bSaswad\b", "Saswad, Pune", "Maharashtra", 18.3474, 74.0315),
    (r"\bAhilyanagar\b|\bAhmednagar\b", "Ahilyanagar", "Maharashtra", 19.0948, 74.7480),
    (r"\bAkola\b", "Akola", "Maharashtra", 20.7002, 77.0082),
    (r"\bDighi\b", "Dighi Port, Raigad", "Maharashtra", 18.2880, 72.9780),
    (r"\bTarapur\b|\bVadhavan\b|\bVirar\b", "Palghar (Vadhavan / Tarapur)", "Maharashtra", 19.8600, 72.7380),
    (r"\bDeccan College\b|\bIUCAA\b|\bPune\b(?!.*Mogrus)", "Pune", "Maharashtra", 18.5204, 73.8567),
    (r"\bNagpur\b|\bYantra India Limited\b", "Nagpur", "Maharashtra", 21.1458, 79.0882),
    (r"\bNashik\b", "Nashik", "Maharashtra", 19.9975, 73.7898),
    (r"\bNavi Mumbai\b", "Navi Mumbai", "Maharashtra", 19.0330, 73.0297),
    (r"\bMumbai\b|\bJNPT\b|\bIIT Bombay\b|\bTIFR\b|\bBombay HC\b", "Mumbai", "Maharashtra", 19.0760, 72.8777),
    (r"\bPanaji\b", "Panaji", "Goa", 15.4909, 73.8278),
    (r"\bMalkajgiri\b|\bKamareddi\b|\bSouth Central Railway\b|\bLB Stadium\b|\bARCI\b|\bUoH\b|\bHyderabad\b|\bSecunderabad\b", "Hyderabad", "Telangana", 17.3850, 78.4867),
    (r"\bWarangal\b", "Warangal", "Telangana", 17.9689, 79.5941),
    (r"\bVemagal\b", "Vemagal, Kolar", "Karnataka", 13.1860, 78.0210),
    (r"\bKaiga\b", "Kaiga", "Karnataka", 14.8648, 74.4391),
    (r"\bInstitute of Aerospace Medicine\b|\bIIM-B\b|\bBengaluru\b|\bBangalore\b|\bIISc\b|\bCSIR-NAL\b", "Bengaluru", "Karnataka", 12.9716, 77.5946),
    (r"\bMysuru\b|\bMysore\b", "Mysuru", "Karnataka", 12.2958, 76.6394),
    (r"\bMangaluru\b|\bMangalore\b", "Mangaluru", "Karnataka", 12.9141, 74.8560),
    (r"\bKalakshetra\b|\bIIT Madras\b|\bNIOT\b|\bSouthern Railway\b|\bNational Biodiversity Authority\b|\bChennai\b", "Chennai", "Tamil Nadu", 13.0827, 80.2707),
    (r"\bTiruchirappalli\b|\bTrichy\b", "Tiruchirappalli", "Tamil Nadu", 10.7905, 78.7047),
    (r"\bCoimbatore\b", "Coimbatore", "Tamil Nadu", 11.0168, 76.9558),
    (r"\bMadurai\b", "Madurai", "Tamil Nadu", 9.9252, 78.1198),
    (r"\bKanyakumari\b", "Kanyakumari", "Tamil Nadu", 8.0883, 77.5385),
    (r"\bShendurney\b|\bKollam\b", "Shendurney / Kollam", "Kerala", 8.8932, 77.1200),
    (r"\bIdukki\b", "Idukki", "Kerala", 9.9189, 77.1025),
    (r"\bPalakkad\b", "Palakkad", "Kerala", 10.7867, 76.6548),
    (r"\bKochi\b|\bCochin\b|\bCSL\b", "Kochi", "Kerala", 9.9312, 76.2673),
    (r"\bUniversity of Kerala\b|\bThiruvananthapuram\b|\bTrivandrum\b|\bThumba\b|\bValiamala\b", "Thiruvananthapuram", "Kerala", 8.5241, 76.9366),
    (r"\bKozhikode\b|\bCalicut\b", "Kozhikode", "Kerala", 11.2588, 75.7804),
    (r"\bBay of Bengal\b", "Bay of Bengal (East Coast)", "Odisha", 15.5000, 84.5000),
    (r"\bArabian Sea\b", "Arabian Sea (West Coast)", "Maharashtra", 15.5000, 70.5000),
]

# Explicit New Delhi domestic venues (not "New Delhi Declaration" when joined by foreign states)
INDIA_DELHI_VENUES = (
    r"^(?!.*New Delhi Declaration).*(?:"
    r"\bBharat Mandapam\b|\bYashobhoomi\b|\bRashtrapati Bhavan\b|\bArun Jaitley Stadium\b"
    r"|\bPradhanmantri Sangrahalaya\b|\bYuge Yugeen Bharat\b|\bSushma Swaraj Bhawan\b"
    r"|\bAIIMS New Delhi\b|\bIIT Delhi\b|\bKartavya Bhavan\b|\bRed Fort\b|\bIGI Airport\b|\bCSIR-IGIB\b"
    r"|\bNew Delhi\b|\bDelhi\b(?!.*Mumbai)"
    r")"
)

INDIA_STATES = [
    (r"\bAndhra Pradesh\b|(?-i:\bAP\b)", "Andhra Pradesh", "Andhra Pradesh", 15.9129, 79.7400),
    (r"\bArunachal Pradesh\b|\bArunachal\b", "Arunachal Pradesh", "Arunachal Pradesh", 28.2180, 94.7278),
    (r"\bAssam\b", "Assam", "Assam", 26.2006, 92.9376),
    (r"\bBihar\b", "Bihar", "Bihar", 25.0961, 85.3131),
    (r"\bChhattisgarh\b", "Chhattisgarh", "Chhattisgarh", 21.2787, 81.8661),
    (r"\bGoa\b", "Goa", "Goa", 15.2993, 74.1240),
    (r"\bGujarat\b", "Gujarat", "Gujarat", 22.2587, 71.1924),
    (r"\bHaryana\b", "Haryana", "Haryana", 29.0588, 76.0856),
    (r"\bHimachal Pradesh\b", "Himachal Pradesh", "Himachal Pradesh", 31.1048, 77.1734),
    (r"\bJharkhand\b", "Jharkhand", "Jharkhand", 23.6102, 85.2799),
    (r"\bKarnataka\b", "Karnataka", "Karnataka", 15.3173, 75.7139),
    (r"\bKerala\b|\bKeralam\b", "Kerala", "Kerala", 10.8505, 76.2711),
    (r"\bMadhya Pradesh\b|(?-i:\bMP\b)", "Madhya Pradesh", "Madhya Pradesh", 22.9734, 78.6569),
    (r"\bMaharashtra\b", "Maharashtra", "Maharashtra", 19.7515, 75.7139),
    (r"\bManipur\b", "Manipur", "Manipur", 24.6637, 93.9063),
    (r"\bMeghalaya\b", "Meghalaya", "Meghalaya", 25.4670, 91.3662),
    (r"\bMizoram\b", "Mizoram", "Mizoram", 23.1645, 92.9376),
    (r"\bNagaland\b", "Nagaland", "Nagaland", 26.1584, 94.5624),
    (r"\bOdisha\b|\bOrissa\b", "Odisha", "Odisha", 20.9517, 85.0985),
    (r"\bPunjab\b", "Punjab", "Punjab", 31.1471, 75.3412),
    (r"\bRajasthan\b", "Rajasthan", "Rajasthan", 27.0238, 74.2179),
    (r"\bSikkim\b", "Sikkim", "Sikkim", 27.5330, 88.5122),
    (r"\bTamil Nadu\b|(?-i:\bTN\b)", "Tamil Nadu", "Tamil Nadu", 11.1271, 78.6569),
    (r"\bTelangana\b", "Telangana", "Telangana", 18.1124, 79.0193),
    (r"\bTripura\b", "Tripura", "Tripura", 23.9408, 91.9882),
    (r"\bUttar Pradesh\b|(?-i:\bUP\b)", "Uttar Pradesh", "Uttar Pradesh", 26.8467, 80.9462),
    (r"\bUttarakhand\b", "Uttarakhand", "Uttarakhand", 30.0668, 79.0193),
    (r"\bWest Bengal\b|(?-i:\bWB\b)", "West Bengal", "West Bengal", 22.9868, 87.8550),
    (r"\bJammu and Kashmir\b|\bJammu & Kashmir\b|\bJ&K\b", "Jammu and Kashmir", "Jammu and Kashmir", 33.7782, 76.5762),
    (r"\bLadakh\b", "Ladakh", "Ladakh", 34.2268, 77.5619),
    (r"\bPuducherry\b|\bPondicherry\b", "Puducherry", "Puducherry", 11.9416, 79.8083),
    (r"\bAndaman and Nicobar\b|\bAndamans\b|\bA&N\b", "Andaman and Nicobar Islands", "Andaman and Nicobar Islands", 11.7401, 92.6586),
    (r"\bLakshadweep\b", "Lakshadweep", "Lakshadweep", 10.5667, 72.6417),
    (r"\bDadra and Nagar Haveli\b|\bDaman and Diu\b", "Dadra & Nagar Haveli and Daman & Diu", "Dadra and Nagar Haveli and Daman and Diu", 20.3974, 72.8328),
]

# 2. Specific Foreign Cities / Venues (country matches world-countries.json name!)
WORLD_CITIES = [
    (r"\bDubai\b", "Dubai, UAE", "United Arab Emirates", 25.2048, 55.2708),
    (r"\bAbu Dhabi\b", "Abu Dhabi, UAE", "United Arab Emirates", 24.4539, 54.3773),
    (r"\bBeijing\b", "Beijing, China", "China", 39.9042, 116.4074),
    (r"\bShanghai\b", "Shanghai, China", "China", 31.2304, 121.4737),
    (r"\bColombo\b", "Colombo, Sri Lanka", "Sri Lanka", 6.9271, 79.8612),
    (r"\bValletta\b", "Valletta, Malta", "Malta", 35.8989, 14.5146),
    (r"\bSeattle\b", "Seattle, USA", "United States of America", 47.6062, -122.3321),
    (r"\bDes Moines\b", "Des Moines, Iowa, USA", "United States of America", 41.5868, -93.6250),
    (r"\bNew York\b|\bMetLife Stadium\b|\bNYC\b|\bPulitzer\b|\bECOSOC\b", "New York, USA", "United States of America", 40.7128, -74.0060),
    (r"\bWashington\b|\bIndian Wells\b", "Washington, D.C., USA", "United States of America", 38.9072, -77.0369),
    (r"\bSt\. Louis\b", "St. Louis, USA", "United States of America", 38.6270, -90.1994),
    (r"\bLake Ontario\b", "Lake Ontario, USA", "United States of America", 43.6500, -77.9000),
    (r"\bLondon\b|\bLord's\b|\bWimbledon\b|\bBAFTA\b", "London, UK", "United Kingdom", 51.5072, -0.1276),
    (r"\bManchester\b", "Manchester, UK", "United Kingdom", 53.4808, -2.2426),
    (r"\bGlasgow\b", "Glasgow, Scotland (UK)", "United Kingdom", 55.8642, -4.2518),
    (r"\bParis\b|\bEvian\b|\bVersailles\b|\bFrench Open\b|\bVivaTech\b", "Paris / France", "France", 48.8566, 2.3522),
    (r"\bBerlin\b", "Berlin, Germany", "Germany", 52.5200, 13.4050),
    (r"\bNuremberg\b", "Nuremberg, Germany", "Germany", 49.4521, 11.0767),
    (r"\bMunich\b|\bBonn\b", "Bonn / Germany", "Germany", 50.7374, 7.0982),
    (r"\bVienna\b", "Vienna, Austria", "Austria", 48.2082, 16.3738),
    (r"\bGeneva\b|\bDavos\b|\bWorld Economic Forum\b", "Geneva / Davos, Switzerland", "Switzerland", 46.2044, 6.1432),
    (r"\bRome\b|\bItalian Open\b|\bWorld Food Programme\b|(?-i:\bFAO\b)", "Rome, Italy", "Italy", 41.9028, 12.4964),
    (r"\bMilano Cortina\b", "Milano Cortina, Italy", "Italy", 45.4642, 9.1900),
    (r"\bMonte-Carlo\b", "Monte-Carlo, Monaco", "Monaco", 43.7384, 7.4246),
    (r"\bBangkok\b", "Bangkok, Thailand", "Thailand", 13.7563, 100.5018),
    (r"\bSingapore\b", "Singapore", "Singapore", 1.3521, 103.8198),
    (r"\bTokyo\b|\bJapan Open\b", "Tokyo, Japan", "Japan", 35.6762, 139.6503),
    (r"\bAichi-Nagoya\b|\bOsaka\b", "Aichi-Nagoya, Japan", "Japan", 35.1815, 136.9066),
    (r"\bDushanbe\b|\bAyni Air Base\b", "Dushanbe, Tajikistan", "Tajikistan", 38.5598, 68.7870),
    (r"\bTashkent\b", "Tashkent, Uzbekistan", "Uzbekistan", 41.2995, 69.2401),
    (r"\bSamarkand\b", "Samarkand, Uzbekistan", "Uzbekistan", 39.6542, 66.9597),
    (r"\bBishkek\b", "Bishkek, Kyrgyzstan", "Kyrgyzstan", 42.8746, 74.5698),
    (r"\bUlaanbaatar\b", "Ulaanbaatar, Mongolia", "Mongolia", 47.8864, 106.9057),
    (r"\bCape Town\b", "Cape Town, South Africa", "South Africa", -33.9249, 18.4241),
    (r"\bJohannesburg\b", "Johannesburg, South Africa", "South Africa", -26.2041, 28.0473),
    (r"\bSt\. John's\b", "St. John's, Antigua & Barbuda", "Antigua and Barb.", 17.1274, -61.8468),
    (r"\bSalalah\b", "Salalah, Oman", "Oman", 17.0151, 54.0924),
    (r"\bDhaka\b", "Dhaka, Bangladesh", "Bangladesh", 23.8103, 90.4125),
    (r"\bKathmandu\b", "Kathmandu, Nepal", "Nepal", 27.7172, 85.3240),
    (r"\bThimphu\b|\bPunatsangchhu\b", "Thimphu, Bhutan", "Bhutan", 27.4728, 89.6393),
    (r"\bMoscow\b", "Moscow, Russia", "Russia", 55.7558, 37.6173),
    (r"\bKyiv\b", "Kyiv, Ukraine", "Ukraine", 50.4501, 30.5234),
    (r"\bRiyadh\b|\bMecca\b", "Riyadh, Saudi Arabia", "Saudi Arabia", 24.7136, 46.6753),
    (r"\bDoha\b", "Doha, Qatar", "Qatar", 25.2854, 51.5310),
    (r"\bCairo\b", "Cairo, Egypt", "Egypt", 30.0444, 31.2357),
    (r"\bNairobi\b", "Nairobi, Kenya", "Kenya", -1.2921, 36.8219),
    (r"\bGyeongju\b|\bBusan\b", "Busan / Gyeongju, South Korea", "South Korea", 35.1796, 129.0756),
    (r"\bBelém\b|\bRio Summit\b", "Belém / Brazil", "Brazil", -1.4558, -48.4902),
    (r"\bOslo\b", "Oslo, Norway", "Norway", 59.9139, 10.7522),
    (r"\bAnkara\b", "Ankara, Turkey", "Turkey", 39.9334, 32.8597),
    (r"\bYaoundé\b", "Yaoundé, Cameroon", "Cameroon", 3.8480, 11.5021),
    (r"\bChabahar\b|\bStrait of Hormuz\b", "Chabahar, Iran", "Iran", 25.2919, 60.6430),
    (r"\bGuam\b", "Guam (Pacific)", "United States of America", 13.4443, 144.7937),
    (r"\bGaza\b", "Gaza", "Palestine", 31.5017, 34.4668),
    (r"\bMount Aconcagua\b", "Mount Aconcagua, Argentina", "Argentina", -32.6532, -70.0109),
    (r"\bChristchurch\b", "Christchurch, New Zealand", "New Zealand", -43.5321, 172.6362),
    (r"\bJerusalem\b|\bKnesset\b", "Jerusalem, Israel", "Israel", 31.7683, 35.2137),
    (r"\bSinghasari\b|\bJakarta\b", "Jakarta, Indonesia", "Indonesia", -6.2088, 106.8456),
    (r"\bTaipei\b", "Taipei, Taiwan", "Taiwan", 25.0330, 121.5654),
]

# 3. Foreign Countries & Nationalities -> (regex, display_name, world_country_name, lat, lng)
WORLD_COUNTRIES = [
    (r"\bUnited States\b|\bAmerican\b|(?-i:\bUS\b|\bUSA\b|\bU\.S\.\b)|\bNASA\b|\bArtemis II\b|\bSpaceX\b|\bGoogle\b|\bApple\b|\bOpenAI\b|\bTrump\b|\bUSISPF\b|\bFed Chair\b", "United States", "United States of America", 39.8283, -98.5795),
    (r"\bUnited Kingdom\b|\bBritish\b|(?-i:\bUK\b)|\bEngland\b|\bScotland\b|\bChagos\b", "United Kingdom", "United Kingdom", 54.0000, -2.5000),
    (r"\bSweden\b|\bSwedish\b|\bStockholm\b|(?-i:\bSIPRI\b)", "Sweden", "Sweden", 60.1282, 18.6435),
    (r"\bBhutan\b|\bBhutanese\b", "Bhutan", "Bhutan", 27.5142, 90.4336),
    (r"\bNepal\b|\bNepali\b", "Nepal", "Nepal", 28.3949, 84.1240),
    (r"\bFrance\b|\bFrench\b|\bMacron\b|\bSafran\b|\bCNES\b", "France", "France", 46.2276, 2.2137),
    (r"\bCanada\b|\bCanadian\b|\bMark Carney\b", "Canada", "Canada", 56.1304, -106.3468),
    (r"\bJapan\b|\bJapanese\b|\bSanae Takaichi\b", "Japan", "Japan", 36.2048, 138.2529),
    (r"\bChina\b|\bChinese\b|\bXi Jinping\b", "China", "China", 35.8617, 104.1954),
    (r"\bRussia\b|\bRussian\b|\bPutin\b", "Russia", "Russia", 61.5240, 105.3188),
    (r"\bGermany\b|\bGerman\b|\bFriedrich Merz\b", "Germany", "Germany", 51.1657, 10.4515),
    (r"\bNetherlands\b|\bDutch\b|\bRob Jetten\b|\bASML\b|\bLeiden\b", "Netherlands", "Netherlands", 52.1326, 5.2913),
    (r"\bIsrael\b|\bIsraeli\b", "Israel", "Israel", 31.0461, 34.8516),
    (r"\bIran\b|\bIranian\b|\bKhamenei\b", "Iran", "Iran", 32.4279, 53.6880),
    (r"\bPakistan\b|\bPakistani\b|\bAsim Munir\b", "Pakistan", "Pakistan", 30.3753, 69.3451),
    (r"\bAfghanistan\b|\bAfghan\b", "Afghanistan", "Afghanistan", 33.9391, 67.7100),
    (r"\bBangladesh\b|\bBangladeshi\b|\bSheikh Hasina\b|\bTarique Rahman\b", "Bangladesh", "Bangladesh", 23.6850, 90.3563),
    (r"\bSri Lanka\b|\bSri Lankan\b", "Sri Lanka", "Sri Lanka", 7.8731, 80.7718),
    (r"\bMaldives\b|\bMaldivian\b", "Maldives", "Maldives", 3.2028, 73.2207),
    (r"\bMyanmar\b", "Myanmar", "Myanmar", 21.9162, 95.9560),
    (r"\bMalaysia\b|\bMalaysian\b", "Malaysia", "Malaysia", 4.2105, 101.9758),
    (r"\bSingapore\b|\bSingaporean\b", "Singapore", "Singapore", 1.3521, 103.8198),
    (r"\bIndonesia\b|\bIndonesian\b", "Indonesia", "Indonesia", -0.7893, 113.9213),
    (r"\bThailand\b|\bThai\b", "Thailand", "Thailand", 15.8700, 100.9925),
    (r"\bVietnam\b|\bVietnamese\b", "Vietnam", "Vietnam", 14.0583, 108.2772),
    (r"\bCambodia\b", "Cambodia", "Cambodia", 12.5657, 104.9910),
    (r"\bTimor-Leste\b", "Timor-Leste", "Timor-Leste", -8.8742, 125.7275),
    (r"\bPhilippines\b|\bManila\b|\bADB\b", "Philippines", "Philippines", 12.8797, 121.7740),
    (r"\bSouth Korea\b|\bKorean\b|\bLee Jae Myung\b", "South Korea", "South Korea", 35.9078, 127.7669),
    (r"\bTaiwan\b", "Taiwan", "Taiwan", 23.6978, 120.9605),
    (r"\bAustralia\b|\bAustralian\b", "Australia", "Australia", -25.2744, 133.7751),
    (r"\bNew Zealand\b", "New Zealand", "New Zealand", -40.9006, 174.8860),
    (r"\bSeychelles\b|\bPatrick Herminie\b", "Seychelles", "Seychelles", -4.6796, 55.4920),
    (r"\bFiji\b", "Fiji", "Fiji", -17.7134, 178.0650),
    (r"\bNauru\b|\bNaoero\b", "Nauru", "Nauru", -0.5228, 166.9315),
    (r"\bBarbados\b|\bMia Amor Mottley\b", "Barbados", "Barbados", 13.1939, -59.5432),
    (r"\bTrinidad and Tobago\b|\bTrinidad & Tobago\b", "Trinidad and Tobago", "Trinidad and Tobago", 10.6918, -61.2225),
    (r"\bAntigua and Barbuda\b", "Antigua and Barbuda", "Antigua and Barb.", 17.0608, -61.7964),
    (r"\bCuraçao\b", "Curaçao", "Curaçao", 12.1696, -68.9900),
    (r"\bBrazil\b|\bBrazilian\b|\bLula da Silva\b", "Brazil", "Brazil", -14.2350, -51.9253),
    (r"\bArgentina\b", "Argentina", "Argentina", -38.4161, -63.6167),
    (r"\bChile\b|\bJose Antonio Kast\b", "Chile", "Chile", -35.6751, -71.5430),
    (r"\bVenezuela\b|\bMaduro\b", "Venezuela", "Venezuela", 6.4238, -66.5897),
    (r"\bCosta Rica\b", "Costa Rica", "Costa Rica", 9.7489, -83.7534),
    (r"\bGuatemala\b", "Guatemala", "Guatemala", 15.7835, -90.2308),
    (r"\bUkraine\b|\bUkrainian\b", "Ukraine", "Ukraine", 48.3794, 31.1656),
    (r"\bPoland\b|\bPolish\b", "Poland", "Poland", 51.9194, 19.1451),
    (r"\bItaly\b|\bItalian\b", "Italy", "Italy", 41.8719, 12.5674),
    (r"\bSpain\b|\bSpanish\b", "Spain", "Spain", 40.4637, -3.7492),
    (r"\bAustria\b|\bAustrian\b|\bChristian Stocker\b", "Austria", "Austria", 47.5162, 14.5501),
    (r"\bBelgium\b|\bBelgian\b|\bBart De Wever\b|\bNATO\b|\bEuropean Union\b|(?-i:\bEU\b)", "Belgium (EU / NATO)", "Belgium", 50.5039, 4.4699),
    (r"\bSwitzerland\b|\bSwiss\b|(?-i:\bWHO\b|\bWTO\b|\bWEF\b|\bILO\b|\bWIPO\b|\bITU\b|\bWMO\b|\bIUCN\b)", "Switzerland (UN / Int'l Agencies)", "Switzerland", 46.8182, 8.2275),
    (r"\bNorway\b|\bNorwegian\b", "Norway", "Norway", 60.4720, 8.4689),
    (r"\bFinland\b|\bFinnish\b|\bAlexander Stubb\b", "Finland", "Finland", 61.9241, 25.7482),
    (r"\bDenmark\b|\bDanish\b|\bGreenland\b", "Denmark / Greenland", "Denmark", 56.2639, 9.5018),
    (r"\bIreland\b|\bIrish\b|\bCatherine Connolly\b", "Ireland", "Ireland", 53.1424, -7.6921),
    (r"\bSlovakia\b", "Slovakia", "Slovakia", 48.6690, 19.6990),
    (r"\bCzech Republic\b|\bCzechia\b", "Czech Republic", "Czechia", 49.8175, 15.4730),
    (r"\bHungary\b|\bPeter Magyar\b|\bAndras Baka\b", "Hungary", "Hungary", 47.1625, 19.5033),
    (r"\bBulgaria\b", "Bulgaria", "Bulgaria", 42.7339, 25.4858),
    (r"\bRomania\b", "Romania", "Romania", 45.9432, 24.9668),
    (r"\bMoldova\b", "Moldova", "Moldova", 47.4116, 28.3699),
    (r"\bNorth Macedonia\b", "North Macedonia", "North Macedonia", 41.6086, 21.7453),
    (r"\bMalta\b", "Malta", "Malta", 35.9375, 14.3754),
    (r"\bCyprus\b", "Cyprus", "Cyprus", 35.1264, 33.4299),
    (r"\bArmenia\b", "Armenia", "Armenia", 40.0691, 45.0382),
    (r"\bUzbekistan\b", "Uzbekistan", "Uzbekistan", 41.3775, 64.5853),
    (r"\bTajikistan\b", "Tajikistan", "Tajikistan", 38.8610, 71.2761),
    (r"\bKyrgyzstan\b", "Kyrgyzstan", "Kyrgyzstan", 41.2044, 74.7661),
    (r"\bMongolia\b|\bMongolian\b", "Mongolia", "Mongolia", 46.8625, 103.8467),
    (r"\bTurkey\b|\bTurkiye\b", "Turkey", "Turkey", 38.9637, 35.2433),
    (r"\bSaudi Arabia\b", "Saudi Arabia", "Saudi Arabia", 23.8859, 45.0792),
    (r"\bUnited Arab Emirates\b|(?-i:\bUAE\b)", "United Arab Emirates", "United Arab Emirates", 23.4241, 53.8478),
    (r"\bOman\b", "Oman", "Oman", 21.4735, 55.9754),
    (r"\bBahrain\b|\bCTF 154\b|\bCombined Task Force\b", "Bahrain", "Bahrain", 26.0667, 50.5577),
    (r"\bJordan\b", "Jordan", "Jordan", 30.5852, 36.2384),
    (r"\bEthiopia\b", "Ethiopia", "Ethiopia", 9.1450, 40.4897),
    (r"\bAngola\b", "Angola", "Angola", -11.2027, 17.8739),
    (r"\bBotswana\b", "Botswana", "Botswana", -22.3285, 24.6849),
    (r"\bSouth Africa\b", "South Africa", "South Africa", -30.5595, 22.9375),
    (r"\bKenya\b|(?-i:\bUNEP\b)", "Kenya (UNEP HQ)", "Kenya", -0.0236, 37.9062),
    (r"\bEgypt\b", "Egypt", "Egypt", 26.8206, 30.8025),
    (r"\bWorld Bank\b|(?-i:\bIMF\b)", "Washington, D.C. (World Bank / IMF)", "United States of America", 38.9072, -77.0369),
    (r"(?-i:\bUNGA\b|\bUNSC\b|\bUNDP\b|\bUNICEF\b|\bUNCTAD\b|\bUnited Nations\b)", "New York (United Nations HQ)", "United States of America", 40.7489, -73.9680),
    (r"(?-i:\bOECD\b|\bUNESCO\b|\bFATF\b)", "Paris (UNESCO / OECD / FATF)", "France", 48.8566, 2.3522),
    (r"(?-i:\bIAEA\b)", "Vienna (IAEA HQ)", "Austria", 48.2082, 16.3738),
]

INSTITUTIONAL_HQS = [
    (r"\b(RBI|Reserve Bank of India|SEBI|NABARD|NPCI|BSE|NSE|SIDBI|EXIM Bank|BCCI)\b", "Mumbai (Financial / Regulatory HQ)", "Maharashtra", "India", 19.0760, 72.8777),
    (r"\b(ISRO|IN-SPACe|NSIL|HAL|Hindustan Aeronautics)\b", "Bengaluru (Space & Aero HQ)", "Karnataka", "India", 12.9716, 77.5946),
    (r"\b(IRDAI)\b", "Hyderabad (IRDAI HQ)", "Telangana", "India", 17.3850, 78.4867),
    (r"\b(DRDO|Defence Research and Development|Union Cabinet|Cabinet Committee|Parliament|Lok Sabha|Rajya Sabha|Supreme Court|(?-i:\bSC\b)|NITI Aayog|NITI|Election Commission|(?-i:\bECI\b)|TRAI|FSSAI|ICMR|ICAR|CSIR|NHAI|National Highways|C-DOT|UIDAI|CBSE|NCERT|UGC|AICTE|FCI|Food Corporation of India|APEDA|CCPA|Central Consumer Protection Authority|NACO|DPIIT|DGCA|IMD|CBI|CAG|Central Board|Ministry of|Union Minister|Union Government|Government of India|President Droupadi Murmu|Prime Minister Narendra Modi|PM Modi|Indian Navy|Indian Air Force|Indian Army|Indian Coast Guard|Indian Railways|Ministry|Centre|MeitY|MoD|MHA|MoSPI|DoT|MNRE|NSO|UPSC|BSF|CAPF|ICGS|INS |National Productivity Council|Export Promotion Mission|Military Nursing Service|Doordarshan|Prasar Bharati)\b", "New Delhi (National / Union Govt)", "Delhi", "India", 28.6139, 77.2090),
    (r"\b(India|Indian|Bharat|New Delhi Declaration|Vaibhav Suryavanshi|Mirabai Chanu)\b", "New Delhi (National News)", "Delhi", "India", 28.6139, 77.2090),
]

CATEGORIES = [
    ("Defence & Security", re.compile(r"\b(missile|defence|defense|army|navy|air force|exercise|military|radar|tank|submarine|ins |icgs |drdo|border|counter-terrorism|task force|vessel|aircraft|fighter|ship|coast guard|cybersecurity|prahaar|agni|vajra|tarang shakti|veer guardian|slinex|suryastra|pinaka|pralay|rudram)\b", re.I)),
    ("Science & Space", re.compile(r"\b(isro|space|satellite|gaganyaan|lunar|rocket|quantum|ai |artificial intelligence|semiconductor|telecom|research|scientist|vaccine|virus|fusion|genome|biobank|cyclotron|reactor|observatory|iit|technology|semicon|digital|crispr|processor|microscope|cosmic)\b", re.I)),
    ("Environment & Wildlife", re.compile(r"\b(national park|tiger reserve|wildlife|species|wetland|ramsar|forest|biodiversity|climate|solar|renewable|wind|mangrove|river|conservation|cyclone|frog|gecko|ant|moth|fish|cheetah|lion|bee|flora|fauna|green|gharial|dolphin|turtle|ozone|net zero|carbon)\b", re.I)),
    ("Economy & Banking", re.compile(r"\b(rbi|sebi|bank|crore|gdp|inflation|trade|export|import|startup|fund|budget|tariff|investment|fdi|tax|loan|kisan credit|msme|economy|economic|fiscal|stock|rupee|finance|gift city|sez|upi|forex|msp|cpi|wpi|iip|finance commission)\b", re.I)),
    ("Infrastructure & Transport", re.compile(r"\b(railway|metro|highway|expressway|airport|port|waterway|bridge|tunnel|setu|toll|bus|cargo|aviation|rail|kavach|bullet train|power project|broadband|rrts|vande bharat|dfc|corridor|hydroelectric)\b", re.I)),
    ("Sports & Awards", re.compile(r"\b(cricket|world cup|khelo india|olympic|medal|championship|award|prize|hockey|chess|boxing|shooting|weightlifting|athlete|player|stadium|bafta|nobel|film festival|iffi|karateka|grandmaster|ipl|ranji|padma|booker|jnanpith|oscar|laureus|fifa|tennis|badminton)\b", re.I)),
    ("Culture & Heritage", re.compile(r"\b(festival|museum|art|heritage|temple|statue|writer|author|actor|cinema|film|diwali|deepavali|chhath|hornbill|bali yatra|kathakali|bastar|thewa|sand art|gi status|geographical indication|classical|unesco|deepotsav|vande mataram)\b", re.I)),
    ("Health & Education", re.compile(r"\b(health|hospital|aiims|disease|tb|tuberculosis|hiv|nutrition|literacy|literate|ullas|education|school|university|scholarship|exam|cbse|ayush|medical|pharma|drug|vaccination|hpv|malaria|trachoma|udise|aishe)\b", re.I)),
]

PD_SECTION_CAT = {
    "National & Governance": "Governance & Policy",
    "International & Summits": "Governance & Policy",
    "Economy, Reports & Indices": "Economy & Banking",
    "Science, Tech, Space & Defence": "Science & Space",
    "Environment, Ecology & Climate": "Environment & Wildlife",
    "Sports": "Sports & Awards",
    "Appointments, Awards, Books, Days & Miscellaneous": "Governance & Policy",
    "Focus & Key Supreme Court Judgements": "Governance & Policy",
}

def classify_category(text, fallback="Governance & Policy"):
    for cat, rx in CATEGORIES:
        if rx.search(text):
            return cat
    return fallback

def geotag_item(q, a):
    txt = f"{q} {a}"

    # 1. Explicit Indian regional cities/landmarks/parks/institutes (always pinpoint on India)
    for rx, loc_name, st_name, lat, lng in INDIA_PLACES:
        if re.search(rx, txt, re.I):
            return {
                "scope": "city",
                "locationName": loc_name,
                "state": st_name,
                "country": "India",
                "lat": lat,
                "lng": lng,
            }

    # 2. Explicit Indian states/UTs
    for rx, loc_name, st_name, lat, lng in INDIA_STATES:
        if re.search(rx, txt, re.I):
            return {
                "scope": "state",
                "locationName": loc_name,
                "state": st_name,
                "country": "India",
                "lat": lat,
                "lng": lng,
            }

    # 3. Specific foreign cities/venues (e.g. Dubai, Beijing, Colombo, Seattle, Paris, Geneva, Tokyo...)
    for rx, loc_name, country_name, lat, lng in WORLD_CITIES:
        if re.search(rx, txt, re.I):
            return {
                "scope": "international",
                "locationName": loc_name,
                "state": country_name,
                "country": country_name,
                "lat": lat,
                "lng": lng,
            }

    # 4. Explicit New Delhi domestic venue (only when an actual Delhi venue/meeting is named!)
    if re.search(INDIA_DELHI_VENUES, txt, re.I):
        return {
            "scope": "city",
            "locationName": "New Delhi",
            "state": "Delhi",
            "country": "India",
            "lat": 28.6139,
            "lng": 77.2090,
        }

    # 5. Foreign countries / bilateral partners / global agencies (places India+Partner news on Partner Nation, NOT Delhi!)
    for rx, loc_name, country_name, lat, lng in WORLD_COUNTRIES:
        if re.search(rx, txt, re.I):
            return {
                "scope": "international",
                "locationName": loc_name,
                "state": country_name,
                "country": country_name,
                "lat": lat,
                "lng": lng,
            }

    # 6. Purely domestic Indian institutions & national policy
    for rx, loc_name, st_name, country_name, lat, lng in INSTITUTIONAL_HQS:
        if re.search(rx, txt, re.I):
            return {
                "scope": "national",
                "locationName": loc_name,
                "state": st_name,
                "country": country_name,
                "lat": lat,
                "lng": lng,
            }

    # 7. Remaining non-geographic items (abstract science/astronomy/global days/etc.) -> Unlocated list
    return {
        "scope": "unlocated",
        "locationName": "Global / Non-Geographic",
        "state": "Unlocated",
        "country": "Global",
        "lat": None,
        "lng": None,
    }

def extract_chronicle():
    out = []
    for fname, (mname, mnum) in sorted(CHRONICLE_MONTHS.items(), key=lambda x: x[1][1]):
        if not os.path.exists(fname):
            continue
        doc = fitz.open(fname)
        lines = []
        for page in doc:
            for line in page.get_text().splitlines():
                s = line.strip()
                if not s:
                    continue
                if (
                    s.startswith("www.chronicleindia.in")
                    or s.startswith("Date:")
                    or re.match(r"^Page \d+$", s)
                    or s.startswith("Oneliner Current Affairs")
                ):
                    continue
                lines.append(s)
        joined = "\n".join(lines)
        chunks = re.split(r"(?m)^(?=\d+\.\s+)", joined)
        for ch in chunks:
            ch = ch.strip()
            if not ch:
                continue
            m = re.match(r"^(\d+)\.\s+(.*)$", ch, re.S)
            if not m:
                continue
            num = int(m.group(1))
            body = re.sub(r"\s+", " ", m.group(2)).strip()
            for lig, rep in [("\ufb01", "fi"), ("\ufb02", "fl"), ("\ufb00", "ff"), ("\ufb03", "ffi"), ("\ufb04", "ffl")]:
                body = body.replace(lig, rep)
            if " -- " in body:
                q, a = body.rsplit(" -- ", 1)
            elif " - - " in body:
                q, a = body.rsplit(" - - ", 1)
            else:
                q, a = body, ""
            q = q.strip()
            a = a.strip()
            geo = geotag_item(q, a)
            cat = classify_category(f"{q} {a}")
            out.append({
                "id": f"chronicle-{mname.lower()}-{num}",
                "sourceType": "Chronicle",
                "month": mname,
                "monthNum": mnum,
                "num": num,
                "source": fname,
                "question": q,
                "answer": a,
                "category": cat,
                **geo,
            })
    return out

def split_outside_parens(s):
    parts, buf, depth = [], [], 0
    for ch in s:
        if ch == "(":
            depth += 1
        elif ch == ")" and depth > 0:
            depth -= 1
        if ch == ";" and depth == 0:
            parts.append("".join(buf).strip())
            buf = []
        else:
            buf.append(ch)
    if buf:
        parts.append("".join(buf).strip())
    return [p for p in parts if p]

def clean_md(s):
    s = re.sub(r"\*\*(.+?)\*\*", r"\1", s)
    s = re.sub(r"\*(.+?)\*", r"\1", s)
    return s.strip()

def extract_pd():
    if not os.path.exists(PD_MD_PATH):
        return []
    with open(PD_MD_PATH, encoding="utf-8") as f:
        text = f.read()

    out = []
    month = None
    section = "National & Governance"
    counters = {}

    for line in text.splitlines():
        m_issue = re.match(
            r"^##\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+2026 Issue",
            line,
        )
        if m_issue:
            month = m_issue.group(1)
            counters[month] = 0
            continue
        m_sec = re.match(r"^###\s+(.+)$", line)
        if m_sec and month:
            section = re.sub(r"\s*\(.*?\)\s*$", "", m_sec.group(1).strip())
            continue
        m_bul = re.match(r"^-\s+\*\*(.+?):\*\*\s+(.+)$", line)
        if m_bul and month:
            title = clean_md(m_bul.group(1))
            body = clean_md(m_bul.group(2))
            clauses = split_outside_parens(body)
            for clause in clauses:
                c = re.sub(r"^and\s+", "", clause).strip()
                if not c:
                    continue
                if c[0].islower():
                    c = c[0].upper() + c[1:]
                if not c.endswith((".", "!", "?")):
                    c += "."
                counters[month] += 1
                num = counters[month]
                q = f"{title} ({section})"
                geo = geotag_item(q, c)
                fallback_cat = PD_SECTION_CAT.get(section, "Governance & Policy")
                cat = classify_category(f"{title} {c}", fallback=fallback_cat)
                out.append({
                    "id": f"pd-{month.lower()}-{num}",
                    "sourceType": "PD",
                    "month": month,
                    "monthNum": MONTH_NUM_MAP[month],
                    "num": num,
                    "source": f"PD {month} 2026",
                    "question": q,
                    "answer": c,
                    "category": cat,
                    **geo,
                })
    return out

def main():
    chronicle_items = extract_chronicle()
    pd_items = extract_pd()
    all_items = chronicle_items + pd_items

    # Apply deterministic golden-angle spiral offset per base (lat, lng)
    groups = {}
    for it in all_items:
        if it["lat"] is not None and it["lng"] is not None:
            key = (round(it["lat"], 4), round(it["lng"], 4))
            groups.setdefault(key, []).append(it)

    golden_angle = math.pi * (3 - math.sqrt(5))
    for key, grp in groups.items():
        if len(grp) == 1:
            grp[0]["baseLat"] = grp[0]["lat"]
            grp[0]["baseLng"] = grp[0]["lng"]
            continue
        base_lat, base_lng = key
        # Gentler spread at global scale so hubs spread evenly without overflowing
        step = 0.032 if len(grp) < 40 else 0.025
        for idx, it in enumerate(grp):
            it["baseLat"] = base_lat
            it["baseLng"] = base_lng
            if idx == 0:
                continue
            r = step * math.sqrt(idx)
            theta = idx * golden_angle
            cos_lat = max(0.25, math.cos(math.radians(base_lat)))
            it["lat"] = round(base_lat + r * math.sin(theta), 5)
            it["lng"] = round(base_lng + r * math.cos(theta) / cos_lat, 5)

    os.makedirs("src/data", exist_ok=True)
    with open("src/data/newsData.json", "w", encoding="utf-8") as f:
        json.dump(all_items, f, ensure_ascii=False, indent=2)

    from collections import Counter
    print("Total items:", len(all_items))
    print("Scopes:", dict(Counter(x["scope"] for x in all_items)))
    print("Delhi count:", sum(1 for x in all_items if x["state"] == "Delhi"))
    print("Top countries:", Counter(x["country"] for x in all_items).most_common(20))
    print("Countries covered:", len(set(x["country"] for x in all_items)))

if __name__ == "__main__":
    main()
