import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { feature } from 'topojson-client';
import { Compass, Globe, Minus, Plus, RotateCcw } from 'lucide-react';
import { BASEMAPS, CATEGORY_COLOR_MAP, MONTH_COLOR_MAP } from '../constants/layers';

const WORLD_CENTER = [22, 22];
const WORLD_ZOOM = 2;
const INDIA_CENTER = [22.4, 82.6];
const INDIA_ZOOM = 5;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function unwrapRing(ring) {
  if (!ring.length) return ring;
  const out = [[ring[0][0], ring[0][1]]];
  for (let i = 1; i < ring.length; i++) {
    let lng = ring[i][0];
    const lat = ring[i][1];
    const prevLng = out[i - 1][0];
    while (lng - prevLng > 180) lng -= 360;
    while (prevLng - lng > 180) lng += 360;
    out.push([lng, lat]);
  }
  return out;
}

function fixAntimeridian(geojson) {
  for (const feat of geojson.features) {
    const g = feat.geometry;
    if (!g) continue;
    if (g.type === 'Polygon') {
      g.coordinates = g.coordinates.map(unwrapRing);
    } else if (g.type === 'MultiPolygon') {
      g.coordinates = g.coordinates.map((poly) => poly.map(unwrapRing));
    }
  }
  return geojson;
}

function getPolygonCentroid(geometry) {
  let coords = [];
  if (geometry.type === 'Polygon') {
    coords = geometry.coordinates[0];
  } else if (geometry.type === 'MultiPolygon') {
    let best = geometry.coordinates[0][0];
    for (const poly of geometry.coordinates) {
      if (poly[0].length > best.length) best = poly[0];
    }
    coords = best;
  }
  if (!coords.length) return [22.5, 80.0];
  let sumLng = 0;
  let sumLat = 0;
  for (const pt of coords) {
    sumLng += pt[0];
    sumLat += pt[1];
  }
  return [sumLat / coords.length, sumLng / coords.length];
}

export default function IndiaMap({
  items,
  selectedNews,
  onSelectNews,
  selectedRegion,
  onSelectRegion,
  basemapId,
  showStates,
  showDistricts,
  showLabels,
  colorBy,
  displayMode,
  hasDetailPanel,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const countriesLayerRef = useRef(null);
  const districtLayerRef = useRef(null);
  const stateLayerRef = useRef(null);
  const labelLayerRef = useRef(null);
  const markerLayerRef = useRef(null);
  const highlightLayerRef = useRef(null);
  const markersByIdRef = useRef(new Map());
  const selectedIdRef = useRef(null);

  selectedIdRef.current = selectedNews?.id || null;

  const [geoData, setGeoData] = useState(null);
  const [hoveredRegion, setHoveredRegion] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(WORLD_ZOOM);

  const basemap = useMemo(
    () => BASEMAPS.find((b) => b.id === basemapId) || BASEMAPS[0],
    [basemapId]
  );

  // Count visible items per country and per Indian state
  const { countryCounts, stateCounts } = useMemo(() => {
    const countries = {};
    const states = {};
    for (const item of items) {
      if (item.country) {
        countries[item.country] = (countries[item.country] || 0) + 1;
      }
      if (item.country === 'India' && item.state) {
        states[item.state] = (states[item.state] || 0) + 1;
      }
    }
    return { countryCounts: countries, stateCounts: states };
  }, [items]);

  // Load World Countries + India TopoJSON once
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`${import.meta.env.BASE_URL}data/world-countries.json`).then((r) => r.json()),
      fetch(`${import.meta.env.BASE_URL}data/india-topo.json`).then((r) => r.json()),
    ])
      .then(([worldTopo, indiaTopo]) => {
        if (!active) return;
        const worldGeo = feature(worldTopo, worldTopo.objects.countries);
        // Filter out India polygon from world-countries so official 36-State india-topo draws India cleanly on top
        worldGeo.features = worldGeo.features.filter(
          (f) => f.properties?.name !== 'India' && f.properties?.name !== 'Antarctica'
        );
        fixAntimeridian(worldGeo);
        const statesGeo = feature(indiaTopo, indiaTopo.objects.states);
        const districtsGeo = feature(indiaTopo, indiaTopo.objects.districts);
        setGeoData({ worldGeo, statesGeo, districtsGeo });
      })
      .catch((err) => console.error('Failed to load map TopoJSON:', err));
    return () => {
      active = false;
    };
  }, []);

  // Initialize Leaflet map once (World View)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: WORLD_CENTER,
      zoom: WORLD_ZOOM,
      minZoom: 2,
      maxZoom: 12,
      maxBounds: [
        [-82, -185],
        [85, 185],
      ],
      maxBoundsViscosity: 0.85,
      zoomControl: false,
      attributionControl: false,
      preferCanvas: false,
    });

    map.createPane('countriesPane').style.zIndex = 300;
    map.createPane('districtsPane').style.zIndex = 310;
    map.createPane('statesPane').style.zIndex = 320;
    map.createPane('labelsPane').style.zIndex = 340;
    map.createPane('dotsPane').style.zIndex = 450;
    map.createPane('highlightPane').style.zIndex = 470;

    tileLayerRef.current = L.layerGroup().addTo(map);
    countriesLayerRef.current = L.layerGroup().addTo(map);
    districtLayerRef.current = L.layerGroup().addTo(map);
    stateLayerRef.current = L.layerGroup().addTo(map);
    labelLayerRef.current = L.layerGroup().addTo(map);
    markerLayerRef.current = L.layerGroup().addTo(map);
    highlightLayerRef.current = L.layerGroup().addTo(map);

    map.on('zoomend', () => {
      setZoomLevel(map.getZoom());
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update basemap tiles & light/dark container class
  useEffect(() => {
    const map = mapRef.current;
    const container = containerRef.current;
    if (!map || !container || !tileLayerRef.current) return;

    tileLayerRef.current.clearLayers();
    if (basemap.isLight) {
      container.classList.add('atlas-light');
    } else {
      container.classList.remove('atlas-light');
    }

    if (basemap.tileUrl) {
      L.tileLayer(basemap.tileUrl, {
        subdomains: 'abcd',
        maxZoom: 19,
        noWrap: true,
        opacity: basemap.isLight ? 0.85 : 0.9,
      }).addTo(tileLayerRef.current);
    }
  }, [basemap]);

  // Render World Countries layer
  useEffect(() => {
    const layer = countriesLayerRef.current;
    if (!layer || !geoData) return;
    layer.clearLayers();

    L.geoJSON(geoData.worldGeo, {
      pane: 'countriesPane',
      style: (feat) => {
        const cName = feat.properties?.name || '';
        const count = countryCounts[cName] || 0;
        const isSelected =
          selectedRegion?.type === 'country' && selectedRegion.name === cName;

        let fillColor = basemap.isLight ? '#e8eef5' : '#0f1b2e';
        if (basemap.tileUrl) {
          fillColor = isSelected ? '#c084fc' : 'transparent';
        } else if (isSelected) {
          fillColor = basemap.isLight ? '#ddd6fe' : '#2e1f4d';
        } else if (count > 0) {
          fillColor = basemap.isLight ? '#f4f8fc' : '#14233b';
        }

        return {
          color: isSelected
            ? '#c084fc'
            : basemap.isLight
              ? 'rgba(71, 85, 105, 0.32)'
              : 'rgba(148, 163, 184, 0.22)',
          weight: isSelected ? 1.8 : 0.7,
          fillColor,
          fillOpacity: basemap.tileUrl ? (isSelected ? 0.2 : 0.01) : 0.9,
        };
      },
      onEachFeature: (feat, cLayer) => {
        const cName = feat.properties?.name || '';
        cLayer.on({
          mouseover: (e) => {
            setHoveredRegion({ type: 'country', name: cName });
            const isSel =
              selectedRegion?.type === 'country' && selectedRegion.name === cName;
            if (!isSel) {
              e.target.setStyle({
                weight: 1.5,
                color: '#c084fc',
                fillOpacity: basemap.tileUrl ? 0.1 : 0.96,
              });
            }
          },
          mouseout: (e) => {
            setHoveredRegion((prev) =>
              prev?.type === 'country' && prev.name === cName ? null : prev
            );
            const isSel =
              selectedRegion?.type === 'country' && selectedRegion.name === cName;
            if (!isSel) {
              e.target.setStyle({
                weight: 0.7,
                color: basemap.isLight
                  ? 'rgba(71, 85, 105, 0.32)'
                  : 'rgba(148, 163, 184, 0.22)',
                fillOpacity: basemap.tileUrl ? 0.01 : 0.9,
              });
            }
          },
          click: () => {
            const already =
              selectedRegion?.type === 'country' && selectedRegion.name === cName;
            onSelectRegion(already ? null : { type: 'country', name: cName });
          },
        });
      },
    }).addTo(layer);
  }, [geoData, basemap, countryCounts, selectedRegion, onSelectRegion]);

  // Update District borders layer (India)
  useEffect(() => {
    const layer = districtLayerRef.current;
    if (!layer || !geoData) return;
    layer.clearLayers();
    if (!showDistricts) return;

    L.geoJSON(geoData.districtsGeo, {
      pane: 'districtsPane',
      interactive: false,
      style: {
        color: basemap.isLight ? 'rgba(71, 85, 105, 0.25)' : 'rgba(148, 163, 184, 0.16)',
        weight: 0.65,
        fill: false,
      },
    }).addTo(layer);
  }, [geoData, showDistricts, basemap]);

  // Update India State/UT borders & interactive hover/click
  useEffect(() => {
    const layer = stateLayerRef.current;
    if (!layer || !geoData) return;
    layer.clearLayers();

    if (!showStates && basemap.tileUrl) return;

    L.geoJSON(geoData.statesGeo, {
      pane: 'statesPane',
      style: (feat) => {
        const stName = feat.properties.st_nm;
        const count = stateCounts[stName] || 0;
        const isSelected =
          (selectedRegion?.type === 'state' && selectedRegion.name === stName) ||
          (selectedRegion?.type === 'country' && selectedRegion.name === 'India');

        let fillColor = basemap.isLight ? '#f8fafc' : '#132038';
        if (basemap.tileUrl) {
          fillColor = isSelected ? '#38bdf8' : 'transparent';
        } else if (isSelected) {
          fillColor = basemap.isLight ? '#bae6fd' : '#1e3a5f';
        } else if (count > 0) {
          fillColor = basemap.isLight ? '#eef6fc' : '#182b4a';
        }

        return {
          color: isSelected
            ? '#38bdf8'
            : basemap.isLight
              ? 'rgba(51, 65, 85, 0.45)'
              : 'rgba(148, 163, 184, 0.34)',
          weight: isSelected ? 2 : showStates ? 1.0 : 0.5,
          fillColor,
          fillOpacity: basemap.tileUrl ? (isSelected ? 0.18 : 0.01) : isSelected ? 0.94 : 0.9,
        };
      },
      onEachFeature: (feat, stLayer) => {
        const stName = feat.properties.st_nm;
        stLayer.on({
          mouseover: (e) => {
            setHoveredRegion({ type: 'state', name: stName });
            const isSel =
              selectedRegion?.type === 'state' && selectedRegion.name === stName;
            if (!isSel) {
              e.target.setStyle({
                weight: 1.8,
                color: '#f59e0b',
                fillOpacity: basemap.tileUrl ? 0.1 : 0.96,
              });
            }
          },
          mouseout: (e) => {
            setHoveredRegion((prev) =>
              prev?.type === 'state' && prev.name === stName ? null : prev
            );
            const isSel =
              selectedRegion?.type === 'state' && selectedRegion.name === stName;
            if (!isSel) {
              e.target.setStyle({
                weight: showStates ? 1.0 : 0.5,
                color: basemap.isLight
                  ? 'rgba(51, 65, 85, 0.45)'
                  : 'rgba(148, 163, 184, 0.34)',
                fillOpacity: basemap.tileUrl ? 0.01 : 0.9,
              });
            }
          },
          click: () => {
            const already =
              selectedRegion?.type === 'state' && selectedRegion.name === stName;
            onSelectRegion(already ? null : { type: 'state', name: stName });
          },
        });
      },
    }).addTo(layer);
  }, [geoData, showStates, basemap, stateCounts, selectedRegion, onSelectRegion]);

  // India State labels layer (visible when zoomed in >= 4)
  useEffect(() => {
    const layer = labelLayerRef.current;
    if (!layer || !geoData) return;
    layer.clearLayers();
    if (!showLabels || zoomLevel < 4) return;

    for (const feat of geoData.statesGeo.features) {
      const stName = feat.properties.st_nm;
      if (!stName) continue;
      if (
        zoomLevel < 6 &&
        ['Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Puducherry', 'Lakshadweep', 'Delhi'].includes(
          stName
        )
      ) {
        continue;
      }
      const center = getPolygonCentroid(feat.geometry);
      const shortName =
        stName === 'Andaman and Nicobar Islands'
          ? 'Andaman & Nicobar'
          : stName === 'Jammu and Kashmir'
            ? 'J&K'
            : stName === 'Arunachal Pradesh'
              ? 'Arunachal'
              : stName === 'Himachal Pradesh'
                ? 'Himachal'
                : stName;

      const marker = L.circleMarker(center, {
        pane: 'labelsPane',
        radius: 0,
        opacity: 0,
        fillOpacity: 0,
        interactive: false,
      });
      marker.bindTooltip(shortName, {
        permanent: true,
        direction: 'center',
        className: 'state-label-tooltip',
      });
      marker.addTo(layer);
    }
  }, [geoData, showLabels, zoomLevel]);

  // Render geo-tagged news dots or cluster bubbles
  useEffect(() => {
    const layer = markerLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    markersByIdRef.current.clear();

    if (displayMode === 'clusters') {
      const hubs = new Map();
      for (const item of items) {
        const key = `${item.baseLat ?? item.lat}|${item.baseLng ?? item.lng}|${item.locationName}`;
        if (!hubs.has(key)) {
          hubs.set(key, {
            lat: item.baseLat ?? item.lat,
            lng: item.baseLng ?? item.lng,
            locationName: item.locationName,
            items: [],
          });
        }
        hubs.get(key).items.push(item);
      }

      for (const hub of hubs.values()) {
        const count = hub.items.length;
        const first = hub.items[0];
        const color =
          colorBy === 'category'
            ? CATEGORY_COLOR_MAP[first.category] || '#38bdf8'
            : MONTH_COLOR_MAP[first.month] || '#38bdf8';
        const size = Math.min(44, Math.max(20, 16 + Math.sqrt(count) * 4));

        const icon = L.divIcon({
          className: '',
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
          html: `<div style="
            width:${size}px;height:${size}px;border-radius:9999px;
            background:${count > 1 ? 'rgba(15,23,42,0.88)' : color};
            border:2.5px solid ${color};
            color:#f8fafc;
            display:flex;align-items:center;justify-content:center;
            font-weight:700;font-size:${count > 99 ? 10 : 11.5}px;
            box-shadow:0 4px 14px rgba(0,0,0,0.45);
            cursor:pointer;
          ">${count}</div>`,
        });

        const marker = L.marker([hub.lat, hub.lng], { icon, pane: 'dotsPane' });
        marker.bindTooltip(
          `<div class="text-xs"><div class="font-semibold text-amber-300">${escapeHtml(
            hub.locationName
          )}</div><div class="text-slate-300 mt-0.5">${count} news ${
            count === 1 ? 'item' : 'items'
          } · Click to inspect</div></div>`,
          { className: 'news-tooltip', direction: 'top', offset: [0, -8] }
        );
        marker.on('click', () => {
          onSelectNews(first);
          if (mapRef.current && mapRef.current.getZoom() < 5 && count > 1) {
            mapRef.current.flyTo([hub.lat, hub.lng], 5, { duration: 0.65 });
          }
        });
        marker.addTo(layer);
      }
      return;
    }

    const baseRadius =
      zoomLevel >= 8 ? 7 : zoomLevel >= 6 ? 5.5 : zoomLevel >= 4 ? 4.6 : 3.8;

    for (const item of items) {
      if (item.lat == null || item.lng == null) continue;
      const color =
        colorBy === 'category'
          ? CATEGORY_COLOR_MAP[item.category] || '#38bdf8'
          : MONTH_COLOR_MAP[item.month] || '#38bdf8';

      const dot = L.circleMarker([item.lat, item.lng], {
        pane: 'dotsPane',
        radius: item.scope === 'city' ? baseRadius + 0.6 : baseRadius,
        fillColor: color,
        color: basemap.isLight ? '#0f172a' : '#0b1322',
        weight: 1.0,
        opacity: 1,
        fillOpacity: 0.9,
      });

      const srcBadge =
        item.sourceType === 'PD'
          ? `<span style="background:rgba(168,85,247,0.2);color:#d8b4fe;border:1px solid rgba(168,85,247,0.4);padding:1px 6px;border-radius:9999px;font-size:10px;font-weight:700;">PD</span>`
          : `<span style="background:rgba(56,189,248,0.16);color:#7dd3fc;border:1px solid rgba(56,189,248,0.35);padding:1px 6px;border-radius:9999px;font-size:10px;font-weight:600;">Chronicle</span>`;

      const cardHtml = `<div class="text-xs leading-relaxed">
          <div class="flex flex-wrap items-center gap-1.5 mb-1.5">
            <span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background:${color};flex-shrink:0;"></span>
            <span class="font-semibold text-amber-300">${escapeHtml(item.month)} 2026</span>
            <span class="text-slate-400">·</span>
            <span class="text-slate-200 font-medium">${escapeHtml(item.locationName)}</span>
            ${srcBadge}
          </div>
          <div class="text-slate-100 font-medium">${escapeHtml(item.question)}</div>
          ${
            item.answer
              ? `<div class="mt-2 pt-1.5 border-t border-slate-700/80 text-amber-300 font-semibold"><span class="text-[10px] uppercase tracking-wider text-slate-400 mr-1.5">Details / Answer:</span>${escapeHtml(item.answer)}</div>`
              : ''
          }
        </div>`;

      dot.bindTooltip(cardHtml, {
        className: 'news-tooltip',
        direction: 'top',
        offset: [0, -6],
      });

      dot.bindPopup(cardHtml, {
        className: 'news-popup',
        maxWidth: 370,
        minWidth: 250,
        offset: [0, -4],
        autoPanPaddingTopLeft: [330, 80],
        autoPanPaddingBottomRight: [380, 75],
      });

      dot.on('mouseover', () => {
        dot.setStyle({
          radius: baseRadius + 2.8,
          weight: 2,
          color: '#ffffff',
          fillOpacity: 1,
        });
      });

      dot.on('mouseout', () => {
        if (selectedIdRef.current !== item.id) {
          dot.setStyle({
            radius: item.scope === 'city' ? baseRadius + 0.6 : baseRadius,
            weight: 1.0,
            color: basemap.isLight ? '#0f172a' : '#0b1322',
            fillOpacity: 0.9,
          });
        }
      });

      dot.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        dot.closeTooltip();
        onSelectNews(item);
      });

      dot.addTo(layer);
      markersByIdRef.current.set(item.id, dot);
      if (selectedIdRef.current === item.id) {
        dot.openPopup();
      }
    }
  }, [items, colorBy, displayMode, zoomLevel, basemap, onSelectNews]);

  // Pulse ring & gentle pan for selected news item
  useEffect(() => {
    const layer = highlightLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();

    if (!selectedNews || selectedNews.lat == null || selectedNews.lng == null) {
      map.closePopup();
      return;
    }

    const color =
      colorBy === 'category'
        ? CATEGORY_COLOR_MAP[selectedNews.category] || '#38bdf8'
        : MONTH_COLOR_MAP[selectedNews.month] || '#38bdf8';

    const pulseIcon = L.divIcon({
      className: '',
      iconSize: [30, 30],
      iconAnchor: [15, 15],
      html: `<div style="position:relative;width:30px;height:30px;display:flex;align-items:center;justify-content:center;pointer-events:none;">
        <span class="selected-dot-pulse" style="position:absolute;inset:0;border-radius:9999px;border:2.5px solid ${color};background:${color}33;"></span>
        <span style="width:12px;height:12px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;box-shadow:0 0 12px ${color};"></span>
      </div>`,
    });

    L.marker([selectedNews.lat, selectedNews.lng], {
      icon: pulseIcon,
      pane: 'highlightPane',
      interactive: false,
    }).addTo(layer);

    const marker = markersByIdRef.current.get(selectedNews.id);
    if (marker && !marker.isPopupOpen()) {
      marker.openPopup();
    }

    const pt = map.latLngToContainerPoint([selectedNews.lat, selectedNews.lng]);
    const size = map.getSize();
    const rightGuard = hasDetailPanel ? 380 : 60;
    const isCovered =
      pt.x < 330 ||
      pt.x > size.x - rightGuard ||
      pt.y < 80 ||
      pt.y > size.y - 75;
    if (isCovered) {
      map.panTo([selectedNews.lat, selectedNews.lng], { animate: true, duration: 0.45 });
    }
  }, [selectedNews, colorBy, hasDetailPanel]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleFocusIndia = () => {
    mapRef.current?.flyTo(INDIA_CENTER, INDIA_ZOOM, { duration: 0.65 });
  };
  const handleResetWorld = () => {
    mapRef.current?.flyTo(WORLD_CENTER, WORLD_ZOOM, { duration: 0.65 });
    onSelectRegion(null);
  };

  const hoveredCount = hoveredRegion
    ? hoveredRegion.type === 'state'
      ? stateCounts[hoveredRegion.name] || 0
      : countryCounts[hoveredRegion.name] || 0
    : 0;

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />

      {/* Hovered Country / Indian State HUD */}
      {hoveredRegion && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-[500] rounded-full border border-slate-700/80 bg-slate-900/92 px-4 py-1.5 text-xs font-medium text-slate-100 shadow-xl backdrop-blur-md flex items-center gap-2">
          <Compass className="h-3.5 w-3.5 text-amber-400" />
          <span>{hoveredRegion.name}</span>
          <span className="text-slate-400">·</span>
          <span className="text-sky-300 font-semibold">
            {hoveredCount} geo-tagged dots
          </span>
          <span className="text-slate-500 hidden sm:inline">· Click to filter</span>
        </div>
      )}

      {/* Map Zoom, Focus India & Reset World Controls */}
      <div
        className={`absolute bottom-5 z-[500] flex flex-col gap-1.5 transition-all duration-200 ${
          hasDetailPanel ? 'right-4 sm:right-[378px]' : 'right-4'
        }`}
      >
        <button
          onClick={handleZoomIn}
          title="Zoom in"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/90 text-slate-200 shadow-lg backdrop-blur-md transition hover:border-slate-500 hover:bg-slate-800 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          onClick={handleZoomOut}
          title="Zoom out"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/90 text-slate-200 shadow-lg backdrop-blur-md transition hover:border-slate-500 hover:bg-slate-800 cursor-pointer"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          onClick={handleFocusIndia}
          title="Zoom to India"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/90 text-[11px] font-bold text-sky-300 shadow-lg backdrop-blur-md transition hover:border-sky-400/60 hover:bg-slate-800 cursor-pointer"
        >
          IN
        </button>
        <button
          onClick={handleResetWorld}
          title="Reset to Full World Map"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/90 text-amber-400 shadow-lg backdrop-blur-md transition hover:border-amber-500/60 hover:bg-slate-800 cursor-pointer"
        >
          <Globe className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
