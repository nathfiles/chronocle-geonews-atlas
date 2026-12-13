export const SOURCES = [
  {
    id: 'Chronicle',
    label: 'Chronicle',
    desc: 'Chronicle Current Affairs PDFs (Feb–Dec 2026)',
    color: '#38bdf8',
  },
  {
    id: 'PD',
    label: 'PD',
    desc: 'Pratiyogita Darpan 2026 One-Liners (Jan–Nov 2026)',
    color: '#a855f7',
  },
];

export const MONTHS = [
  { name: 'January', short: 'Jan', num: 1, color: '#f43f5e' },
  { name: 'February', short: 'Feb', num: 2, color: '#38bdf8' },
  { name: 'March', short: 'Mar', num: 3, color: '#2dd4bf' },
  { name: 'April', short: 'Apr', num: 4, color: '#34d399' },
  { name: 'May', short: 'May', num: 5, color: '#a3e635' },
  { name: 'June', short: 'Jun', num: 6, color: '#facc15' },
  { name: 'July', short: 'Jul', num: 7, color: '#fb923c' },
  { name: 'August', short: 'Aug', num: 8, color: '#f87171' },
  { name: 'September', short: 'Sep', num: 9, color: '#f472b6' },
  { name: 'October', short: 'Oct', num: 10, color: '#c084fc' },
  { name: 'November', short: 'Nov', num: 11, color: '#818cf8' },
  { name: 'December', short: 'Dec', num: 12, color: '#22d3ee' },
];

export const MONTH_COLOR_MAP = Object.fromEntries(MONTHS.map((m) => [m.name, m.color]));

export const SCOPES = [
  {
    id: 'city',
    label: 'India: City & Landmark',
    desc: 'Exact Indian cities, parks, ports, bases & institutes',
    color: '#f59e0b',
  },
  {
    id: 'state',
    label: 'India: State & UT Level',
    desc: 'State-wide schemes, laws & events in India',
    color: '#10b981',
  },
  {
    id: 'national',
    label: 'India: National & HQ',
    desc: 'Domestic Union ministries, RBI, ISRO & DRDO HQs',
    color: '#60a5fa',
  },
  {
    id: 'international',
    label: 'World & Bilateral Nations',
    desc: 'Foreign nations, bilateral partner countries & global summits',
    color: '#c084fc',
  },
];

export const CATEGORIES = [
  { name: 'Governance & Policy', color: '#60a5fa' },
  { name: 'Economy & Banking', color: '#fbbf24' },
  { name: 'Science & Space', color: '#a78bfa' },
  { name: 'Defence & Security', color: '#f87171' },
  { name: 'Sports & Awards', color: '#2dd4bf' },
  { name: 'Environment & Wildlife', color: '#34d399' },
  { name: 'Health & Education', color: '#f472b6' },
  { name: 'Culture & Heritage', color: '#fb923c' },
  { name: 'Infrastructure & Transport', color: '#38bdf8' },
];

export const CATEGORY_COLOR_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.name, c.color]));

export const BASEMAPS = [
  {
    id: 'atlas-dark',
    label: 'World Atlas (Dark)',
    desc: 'Offline vector world countries + 36 Indian States/UTs',
    isLight: false,
    tileUrl: null,
  },
  {
    id: 'atlas-light',
    label: 'World Atlas (Day)',
    desc: 'Offline bright cartographic world & India atlas',
    isLight: true,
    tileUrl: null,
  },
  {
    id: 'carto-dark',
    label: 'Dark Basemap + Borders',
    desc: 'CartoDB Dark Matter tiles + World/India vector borders',
    isLight: false,
    tileUrl: 'https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png',
  },
  {
    id: 'carto-light',
    label: 'Terrain / Street + Borders',
    desc: 'CartoDB Voyager tiles + World/India vector borders',
    isLight: true,
    tileUrl: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png',
  },
];
