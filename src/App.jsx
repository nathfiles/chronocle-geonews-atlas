import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Globe2,
  Layers,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import rawNewsData from './data/newsData.json';
import { CATEGORIES, MONTHS, SCOPES, SOURCES } from './constants/layers';
import IndiaMap from './components/IndiaMap';
import LayersSidebar from './components/LayersSidebar';
import NewsDetailPanel from './components/NewsDetailPanel';
import GlobalNewsModal from './components/GlobalNewsModal';

export default function App() {
  const { mappedItems, unlocatedItems } = useMemo(() => {
    const mapped = [];
    const unlocated = [];
    for (const item of rawNewsData) {
      if (item.scope === 'unlocated' || item.lat == null || item.lng == null) {
        unlocated.push(item);
      } else {
        mapped.push(item);
      }
    }
    return { mappedItems: mapped, unlocatedItems: unlocated };
  }, []);

  // Layer states
  const [selectedSources, setSelectedSources] = useState(
    () => new Set(SOURCES.map((s) => s.id))
  );
  const [selectedMonths, setSelectedMonths] = useState(
    () => new Set(MONTHS.map((m) => m.name))
  );
  const [selectedScopes, setSelectedScopes] = useState(
    () => new Set(SCOPES.map((s) => s.id))
  );
  const [selectedCategories, setSelectedCategories] = useState(
    () => new Set(CATEGORIES.map((c) => c.name))
  );

  // Map overlay & styling states
  const [basemapId, setBasemapId] = useState('atlas-dark');
  const [showStates, setShowStates] = useState(true);
  const [showDistricts, setShowDistricts] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [colorBy, setColorBy] = useState('month');
  const [displayMode, setDisplayMode] = useState('dots');

  // UI & selection states
  const [layersOpen, setLayersOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [selectedNews, setSelectedNews] = useState(null);
  const [showGlobalModal, setShowGlobalModal] = useState(false);
  const [isPlayingTimeline, setIsPlayingTimeline] = useState(false);

  // Timeline playback effect: steps month by month
  useEffect(() => {
    if (!isPlayingTimeline) return;
    const currentList = MONTHS.map((m) => m.name);
    let idx = 0;
    if (selectedMonths.size === 1) {
      const only = Array.from(selectedMonths)[0];
      const found = currentList.indexOf(only);
      idx = found >= 0 ? (found + 1) % currentList.length : 0;
    }
    setSelectedMonths(new Set([currentList[idx]]));

    const timer = setInterval(() => {
      idx = (idx + 1) % currentList.length;
      setSelectedMonths(new Set([currentList[idx]]));
    }, 1500);

    return () => clearInterval(timer);
  }, [isPlayingTimeline]);

  const matchesRegion = (item) => {
    if (!selectedRegion) return true;
    if (selectedRegion.type === 'state') {
      return item.country === 'India' && item.state === selectedRegion.name;
    }
    return item.country === selectedRegion.name;
  };

  // Filter items for map
  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mappedItems.filter((item) => {
      if (!selectedSources.has(item.sourceType || 'Chronicle')) return false;
      if (!selectedMonths.has(item.month)) return false;
      if (!selectedScopes.has(item.scope)) return false;
      if (!selectedCategories.has(item.category)) return false;
      if (!matchesRegion(item)) return false;
      if (q) {
        const hit =
          item.question.toLowerCase().includes(q) ||
          item.answer.toLowerCase().includes(q) ||
          item.locationName.toLowerCase().includes(q) ||
          item.state.toLowerCase().includes(q) ||
          (item.country || '').toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          (item.sourceType || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [
    mappedItems,
    selectedSources,
    selectedMonths,
    selectedScopes,
    selectedCategories,
    selectedRegion,
    searchQuery,
  ]);

  // Counts per facet (respecting other active filters so counts are always meaningful)
  const sourceCounts = useMemo(() => {
    const counts = {};
    for (const item of mappedItems) {
      if (!selectedMonths.has(item.month)) continue;
      if (!selectedScopes.has(item.scope)) continue;
      if (!selectedCategories.has(item.category)) continue;
      if (!matchesRegion(item)) continue;
      const src = item.sourceType || 'Chronicle';
      counts[src] = (counts[src] || 0) + 1;
    }
    return counts;
  }, [mappedItems, selectedMonths, selectedScopes, selectedCategories, selectedRegion]);

  const monthCounts = useMemo(() => {
    const counts = {};
    const q = searchQuery.trim().toLowerCase();
    for (const item of mappedItems) {
      if (!selectedSources.has(item.sourceType || 'Chronicle')) continue;
      if (!selectedScopes.has(item.scope)) continue;
      if (!selectedCategories.has(item.category)) continue;
      if (!matchesRegion(item)) continue;
      if (
        q &&
        !(
          item.question.toLowerCase().includes(q) ||
          item.answer.toLowerCase().includes(q) ||
          item.locationName.toLowerCase().includes(q) ||
          item.state.toLowerCase().includes(q) ||
          (item.country || '').toLowerCase().includes(q)
        )
      ) {
        continue;
      }
      counts[item.month] = (counts[item.month] || 0) + 1;
    }
    return counts;
  }, [mappedItems, selectedSources, selectedScopes, selectedCategories, selectedRegion, searchQuery]);

  const scopeCounts = useMemo(() => {
    const counts = {};
    for (const item of mappedItems) {
      if (!selectedSources.has(item.sourceType || 'Chronicle')) continue;
      if (!selectedMonths.has(item.month)) continue;
      if (!selectedCategories.has(item.category)) continue;
      if (!matchesRegion(item)) continue;
      counts[item.scope] = (counts[item.scope] || 0) + 1;
    }
    return counts;
  }, [mappedItems, selectedSources, selectedMonths, selectedCategories, selectedRegion]);

  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const item of mappedItems) {
      if (!selectedSources.has(item.sourceType || 'Chronicle')) continue;
      if (!selectedMonths.has(item.month)) continue;
      if (!selectedScopes.has(item.scope)) continue;
      if (!matchesRegion(item)) continue;
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [mappedItems, selectedSources, selectedMonths, selectedScopes, selectedRegion]);

  // Handlers
  const toggleSource = (sourceId) => {
    setSelectedSources((prev) => {
      const next = new Set(prev);
      if (next.has(sourceId)) next.delete(sourceId);
      else next.add(sourceId);
      return next;
    });
  };
  const toggleMonth = (monthName) => {
    setIsPlayingTimeline(false);
    setSelectedMonths((prev) => {
      const next = new Set(prev);
      if (next.has(monthName)) next.delete(monthName);
      else next.add(monthName);
      return next;
    });
  };

  const soloMonth = (monthName) => {
    setIsPlayingTimeline(false);
    setSelectedMonths(new Set([monthName]));
  };

  const toggleScope = (scopeId) => {
    setSelectedScopes((prev) => {
      const next = new Set(prev);
      if (next.has(scopeId)) next.delete(scopeId);
      else next.add(scopeId);
      return next;
    });
  };

  const toggleCategory = (catName) => {
    setSelectedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(catName)) next.delete(catName);
      else next.add(catName);
      return next;
    });
  };

  // Clear selectedNews if filtered out
  useEffect(() => {
    if (selectedNews && !visibleItems.some((x) => x.id === selectedNews.id)) {
      setSelectedNews(null);
    }
  }, [visibleItems, selectedNews]);

  // Navigation list for big middle Prev / Next bar & NewsDetailPanel
  const { navItems, navIndex, navLabel, isStateFallback } = useMemo(() => {
    if (!selectedNews) {
      return { navItems: [], navIndex: -1, navLabel: '', isStateFallback: false };
    }
    const sameLoc = visibleItems.filter((x) => x.locationName === selectedNews.locationName);
    if (sameLoc.length > 1) {
      return {
        navItems: sameLoc,
        navIndex: sameLoc.findIndex((x) => x.id === selectedNews.id),
        navLabel: selectedNews.locationName,
        isStateFallback: false,
      };
    }
    if (selectedNews.country && selectedNews.country !== 'India') {
      const sameCountry = visibleItems.filter((x) => x.country === selectedNews.country);
      if (sameCountry.length > 1) {
        return {
          navItems: sameCountry,
          navIndex: sameCountry.findIndex((x) => x.id === selectedNews.id),
          navLabel: selectedNews.country,
          isStateFallback: true,
        };
      }
    }
    const sameState = visibleItems.filter(
      (x) => x.country === 'India' && x.state === selectedNews.state
    );
    if (sameState.length > 1) {
      return {
        navItems: sameState,
        navIndex: sameState.findIndex((x) => x.id === selectedNews.id),
        navLabel: selectedNews.state,
        isStateFallback: true,
      };
    }
    return {
      navItems: visibleItems,
      navIndex: visibleItems.findIndex((x) => x.id === selectedNews.id),
      navLabel: 'World Map',
      isStateFallback: true,
    };
  }, [selectedNews, visibleItems]);

  const handlePrevNews = () => {
    if (navItems.length <= 1 || navIndex < 0) return;
    const prevIdx = (navIndex - 1 + navItems.length) % navItems.length;
    setSelectedNews(navItems[prevIdx]);
  };

  const handleNextNews = () => {
    if (navItems.length <= 1 || navIndex < 0) return;
    const nextIdx = (navIndex + 1) % navItems.length;
    setSelectedNews(navItems[nextIdx]);
  };

  // Keyboard ArrowLeft / ArrowRight support while viewing a news dispatch
  useEffect(() => {
    if (!selectedNews || navItems.length <= 1) return;
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevNews();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextNews();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedNews, navItems, navIndex]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950 select-none">
      {/* Fullscreen Interactive World & India Map */}
      <IndiaMap
        items={visibleItems}
        selectedNews={selectedNews}
        onSelectNews={setSelectedNews}
        selectedRegion={selectedRegion}
        onSelectRegion={setSelectedRegion}
        basemapId={basemapId}
        showStates={showStates}
        showDistricts={showDistricts}
        showLabels={showLabels}
        colorBy={colorBy}
        displayMode={displayMode}
        hasDetailPanel={Boolean(selectedNews)}
      />

      {/* Top Floating Header & Search Bar */}
      <header className="pointer-events-none absolute top-3 left-3 right-3 z-[650] flex flex-wrap items-center justify-between gap-2.5">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => setLayersOpen((o) => !o)}
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-xl backdrop-blur-xl transition cursor-pointer ${
              layersOpen
                ? 'border-amber-400/60 bg-amber-500 text-slate-950'
                : 'border-slate-700/80 bg-slate-900/90 text-slate-100 hover:border-slate-500'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Layers</span>
          </button>

          {/* Quick PD Layer Check/Uncheck Pill */}
          <label
            title="Toggle Pratiyogita Darpan (PD) 2026 news layer on/off"
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold shadow-xl backdrop-blur-xl transition cursor-pointer select-none ${
              selectedSources.has('PD')
                ? 'border-purple-400/60 bg-purple-500/25 text-purple-100 hover:bg-purple-500/35'
                : 'border-slate-700/80 bg-slate-900/90 text-slate-400 hover:border-slate-500 hover:text-slate-200'
            }`}
          >
            <input
              type="checkbox"
              checked={selectedSources.has('PD')}
              onChange={() => toggleSource('PD')}
              className="accent-purple-400 cursor-pointer"
            />
            <span>PD Layer</span>
            <span className="rounded-md bg-slate-950/60 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-purple-300">
              {sourceCounts.PD || 0}
            </span>
          </label>

          <div className="flex items-center gap-2.5 rounded-xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-1.5 shadow-xl backdrop-blur-xl">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow">
              <MapPin className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <h1 className="font-display text-sm font-bold tracking-tight text-white">
                World GeoNews Atlas <span className="text-amber-400">2026</span>
              </h1>
              <p className="hidden sm:block text-[10.5px] text-slate-400">
                Click any dot on the map to read the news dispatch
              </p>
            </div>
          </div>
        </div>

        {/* Center/Right Search + Filter Chips + Counters */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {selectedRegion && (
            <button
              onClick={() => setSelectedRegion(null)}
              className="flex items-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-500/20 px-3 py-2 text-xs font-semibold text-sky-200 shadow-lg backdrop-blur-xl hover:bg-sky-500/30 cursor-pointer"
            >
              <span>
                {selectedRegion.type === 'state' ? 'State' : 'Country'}: {selectedRegion.name}
              </span>
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          {/* Search Input */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search countries, places, ISRO..."
              className="w-52 sm:w-64 rounded-xl border border-slate-700/80 bg-slate-900/90 py-2 pl-8 pr-8 text-xs text-slate-100 placeholder:text-slate-400 shadow-xl backdrop-blur-xl focus:border-amber-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Active Dot Counter Pill */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-200 shadow-xl backdrop-blur-xl">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span className="tabular-nums font-bold text-white">
              {visibleItems.length}
            </span>
            <span className="text-slate-400">/ {mappedItems.length} dots</span>
          </div>

          {/* Non-Geographic / Unlocated News Drawer Trigger */}
          <button
            onClick={() => setShowGlobalModal(true)}
            title="View non-geographic / abstract current affairs without a country pin"
            className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-200 shadow-xl backdrop-blur-xl transition hover:border-sky-400/60 hover:text-white cursor-pointer"
          >
            <Globe2 className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden md:inline">Other</span>
            <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
              {unlocatedItems.length}
            </span>
          </button>
        </div>
      </header>

      {/* Left Collapsible Layers Panel */}
      <LayersSidebar
        isOpen={layersOpen}
        onClose={() => setLayersOpen(false)}
        selectedSources={selectedSources}
        onToggleSource={toggleSource}
        sourceCounts={sourceCounts}
        selectedMonths={selectedMonths}
        onToggleMonth={toggleMonth}
        onSelectAllMonths={() => {
          setIsPlayingTimeline(false);
          setSelectedMonths(new Set(MONTHS.map((m) => m.name)));
        }}
        onClearMonths={() => {
          setIsPlayingTimeline(false);
          setSelectedMonths(new Set());
        }}
        onSoloMonth={soloMonth}
        monthCounts={monthCounts}
        isPlayingTimeline={isPlayingTimeline}
        onTogglePlayTimeline={() => setIsPlayingTimeline((p) => !p)}
        selectedScopes={selectedScopes}
        onToggleScope={toggleScope}
        scopeCounts={scopeCounts}
        selectedCategories={selectedCategories}
        onToggleCategory={toggleCategory}
        onSelectAllCategories={() =>
          setSelectedCategories(new Set(CATEGORIES.map((c) => c.name)))
        }
        onClearCategories={() => setSelectedCategories(new Set())}
        categoryCounts={categoryCounts}
        basemapId={basemapId}
        onChangeBasemap={setBasemapId}
        showStates={showStates}
        onToggleStates={() => setShowStates((v) => !v)}
        showDistricts={showDistricts}
        onToggleDistricts={() => setShowDistricts((v) => !v)}
        showLabels={showLabels}
        onToggleLabels={() => setShowLabels((v) => !v)}
        colorBy={colorBy}
        onChangeColorBy={setColorBy}
        displayMode={displayMode}
        onChangeDisplayMode={setDisplayMode}
      />

      {/* Quick Bottom Month Layer Bar (for rapid 1-click month switching even when sidebar is closed) */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-[550] hidden lg:flex max-w-[calc(100vw-420px)]">
        <div className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-slate-700/80 bg-slate-900/90 px-2 py-1.5 shadow-2xl backdrop-blur-xl">
          <button
            onClick={() => {
              setIsPlayingTimeline(false);
              setSelectedMonths(new Set(MONTHS.map((m) => m.name)));
            }}
            className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
              selectedMonths.size === MONTHS.length
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            All
          </button>
          <div className="h-4 w-px bg-slate-800" />
          {MONTHS.map((m) => {
            const active = selectedMonths.has(m.name);
            return (
              <button
                key={m.name}
                onClick={(e) => {
                  if (e.shiftKey) {
                    toggleMonth(m.name);
                  } else if (selectedMonths.size === 1 && active) {
                    setIsPlayingTimeline(false);
                    setSelectedMonths(new Set(MONTHS.map((x) => x.name)));
                  } else {
                    soloMonth(m.name);
                  }
                }}
                title={`${m.name} (${monthCounts[m.name] || 0}) — Click to isolate, Shift+Click to multi-select`}
                className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-white ring-1 ring-white/15'
                    : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor: m.color,
                    opacity: active ? 1 : 0.35,
                  }}
                />
                <span>{m.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Big Middle Previous / Next Navigation Bar when a news dot is selected */}
      {selectedNews && navItems.length > 1 && (
        <div className="pointer-events-none absolute bottom-4 lg:bottom-16 left-1/2 -translate-x-1/2 z-[620] flex items-center justify-center max-w-[calc(100vw-24px)]">
          <div className="pointer-events-auto flex items-center gap-2 sm:gap-3 rounded-2xl border border-slate-700/90 bg-slate-900/95 p-1.5 shadow-2xl backdrop-blur-xl ring-1 ring-white/10">
            <button
              onClick={handlePrevNews}
              title="Previous news item (Left Arrow)"
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-100 shadow transition hover:border-amber-400/60 hover:bg-slate-700 hover:text-white active:scale-[0.98] cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5 text-amber-400" />
              <span>Previous</span>
            </button>

            <div className="px-2 sm:px-3 text-center min-w-[96px] max-w-[190px]">
              <div className="truncate text-[11px] font-medium text-slate-400">
                {navLabel}
              </div>
              <div className="text-sm font-bold tabular-nums text-white">
                {navIndex + 1} <span className="text-slate-500 font-normal">/</span> {navItems.length}
              </div>
            </div>

            <button
              onClick={handleNextNews}
              title="Next news item (Right Arrow)"
              className="flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow transition hover:bg-amber-400 active:scale-[0.98] cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {/* Right Selected News Card */}
      <NewsDetailPanel
        news={selectedNews}
        navItems={navItems}
        navIndex={navIndex}
        isStateFallback={isStateFallback}
        onSelectNews={setSelectedNews}
        onClose={() => setSelectedNews(null)}
      />

      {/* Non-Geographic / Unlocated News Modal */}
      <GlobalNewsModal
        isOpen={showGlobalModal}
        onClose={() => setShowGlobalModal(false)}
        items={unlocatedItems}
        selectedMonths={selectedMonths}
        selectedSources={selectedSources}
      />
    </div>
  );
}
