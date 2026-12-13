import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Eye,
  EyeOff,
  Layers,
  Map as MapIcon,
  Pause,
  Play,
  Tag,
  X,
} from 'lucide-react';
import { BASEMAPS, CATEGORIES, MONTHS, SCOPES, SOURCES } from '../constants/layers';

function SectionHeader({ icon: Icon, title, badge, isOpen, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className="flex w-full items-center justify-between py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-300 hover:text-white cursor-pointer"
    >
      <span className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 text-amber-400" />
        <span>{title}</span>
      </span>
      <span className="flex items-center gap-1.5">
        {badge && (
          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300">
            {badge}
          </span>
        )}
        {isOpen ? (
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        )}
      </span>
    </button>
  );
}

export default function LayersSidebar({
  isOpen,
  onClose,
  selectedSources,
  onToggleSource,
  sourceCounts,
  selectedMonths,
  onToggleMonth,
  onSelectAllMonths,
  onClearMonths,
  onSoloMonth,
  monthCounts,
  isPlayingTimeline,
  onTogglePlayTimeline,
  selectedScopes,
  onToggleScope,
  scopeCounts,
  selectedCategories,
  onToggleCategory,
  onSelectAllCategories,
  onClearCategories,
  categoryCounts,
  basemapId,
  onChangeBasemap,
  showStates,
  onToggleStates,
  showDistricts,
  onToggleDistricts,
  showLabels,
  onToggleLabels,
  colorBy,
  onChangeColorBy,
  displayMode,
  onChangeDisplayMode,
}) {
  const [sections, setSections] = useState({
    sources: true,
    months: true,
    scope: true,
    categories: false,
    mapLayers: true,
  });

  const toggleSection = (key) =>
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));

  if (!isOpen) return null;

  return (
    <aside className="absolute top-16 left-3 bottom-3 z-[600] flex w-[310px] max-w-[calc(100vw-24px)] flex-col rounded-2xl border border-slate-700/80 bg-slate-900/92 shadow-2xl backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
            <Layers className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-sm font-bold text-white leading-tight">
              Map Layers
            </h2>
            <p className="text-[11px] text-slate-400">
              Filter by month, precision & overlays
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          title="Collapse layers"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Layer Sections */}
      <div className="custom-scroll flex-1 overflow-y-auto px-4 py-2 space-y-3">
        {/* SOURCE LAYERS (Chronicle & PD) */}
        <div className="border-b border-slate-800/80 pb-3">
          <SectionHeader
            icon={BookOpen}
            title="Source Layers"
            badge={`${selectedSources.size}/${SOURCES.length}`}
            isOpen={sections.sources}
            onToggle={() => toggleSection('sources')}
          />
          {sections.sources && (
            <div className="mt-1.5 space-y-1.5">
              {SOURCES.map((src) => {
                const checked = selectedSources.has(src.id);
                const count = sourceCounts[src.id] || 0;
                return (
                  <label
                    key={src.id}
                    className={`flex items-start gap-2.5 rounded-lg p-2 transition cursor-pointer select-none ${
                      checked
                        ? 'bg-slate-800/75 text-slate-100'
                        : 'text-slate-400 hover:bg-slate-800/40'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleSource(src.id)}
                      className="mt-0.5 accent-amber-400 cursor-pointer"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-semibold">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: src.color }}
                          />
                          {src.label}
                        </span>
                        <span className="text-[11px] tabular-nums text-slate-400">
                          {count}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-slate-400 leading-tight mt-0.5">
                        {src.desc}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* MONTH LAYERS */}
        <div className="border-b border-slate-800/80 pb-3">
          <SectionHeader
            icon={Calendar}
            title="Month Layers (2026)"
            badge={`${selectedMonths.size}/${MONTHS.length}`}
            isOpen={sections.months}
            onToggle={() => toggleSection('months')}
          />
          {sections.months && (
            <div className="mt-1.5 space-y-2">
              {/* Quick Actions & Timeline Play */}
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1">
                  <button
                    onClick={onSelectAllMonths}
                    className="rounded-md bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                  >
                    All
                  </button>
                  <button
                    onClick={onClearMonths}
                    className="rounded-md bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700 cursor-pointer"
                  >
                    None
                  </button>
                </div>
                <button
                  onClick={onTogglePlayTimeline}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                    isPlayingTimeline
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-amber-300 hover:bg-slate-700'
                  }`}
                >
                  {isPlayingTimeline ? (
                    <>
                      <Pause className="h-3 w-3" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" /> Play Timeline
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-1">
                {MONTHS.map((m) => {
                  const checked = selectedMonths.has(m.name);
                  const count = monthCounts[m.name] || 0;
                  return (
                    <div
                      key={m.name}
                      className={`group flex items-center justify-between rounded-lg px-2 py-1.5 transition ${
                        checked
                          ? 'bg-slate-800/75 text-slate-100'
                          : 'text-slate-400 hover:bg-slate-800/40'
                      }`}
                    >
                      <label className="flex flex-1 items-center gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleMonth(m.name)}
                          className="sr-only"
                        />
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded border transition ${
                            checked
                              ? 'border-transparent'
                              : 'border-slate-600 bg-slate-900'
                          }`}
                          style={checked ? { backgroundColor: m.color } : undefined}
                        >
                          {checked && (
                            <svg
                              viewBox="0 0 12 12"
                              className="h-2.5 w-2.5 text-slate-950"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.2"
                            >
                              <path d="M2 6l3 3 5-5" />
                            </svg>
                          )}
                        </span>
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: m.color }}
                        />
                        <span className="text-xs font-medium">{m.name}</span>
                      </label>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onSoloMonth(m.name)}
                          title={`Show only ${m.name}`}
                          className="hidden group-hover:inline-flex rounded bg-slate-700/80 px-1.5 py-0.5 text-[10px] font-medium text-amber-300 hover:bg-slate-600 cursor-pointer"
                        >
                          Only
                        </button>
                        <span className="min-w-[26px] text-right text-[11px] tabular-nums text-slate-400">
                          {count}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* GEO-PRECISION / SCOPE LAYERS */}
        <div className="border-b border-slate-800/80 pb-3">
          <SectionHeader
            icon={Crosshair}
            title="Geo Precision Layers"
            badge={`${selectedScopes.size}/${SCOPES.length}`}
            isOpen={sections.scope}
            onToggle={() => toggleSection('scope')}
          />
          {sections.scope && (
            <div className="mt-1.5 space-y-1.5">
              {SCOPES.map((sc) => {
                const checked = selectedScopes.has(sc.id);
                const count = scopeCounts[sc.id] || 0;
                return (
                  <label
                    key={sc.id}
                    className={`flex items-start gap-2.5 rounded-lg p-2 transition cursor-pointer select-none ${
                      checked
                        ? 'bg-slate-800/75 text-slate-100'
                        : 'text-slate-400 hover:bg-slate-800/40'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleScope(sc.id)}
                      className="mt-0.5 accent-amber-400 cursor-pointer"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-medium">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: sc.color }}
                          />
                          {sc.label}
                        </span>
                        <span className="text-[11px] tabular-nums text-slate-400">
                          {count}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-slate-400 leading-tight mt-0.5">
                        {sc.desc}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* TOPIC CATEGORY LAYERS */}
        <div className="border-b border-slate-800/80 pb-3">
          <SectionHeader
            icon={Tag}
            title="Topic Layers"
            badge={`${selectedCategories.size}/${CATEGORIES.length}`}
            isOpen={sections.categories}
            onToggle={() => toggleSection('categories')}
          />
          {sections.categories && (
            <div className="mt-1.5 space-y-1.5">
              <div className="flex items-center gap-1">
                <button
                  onClick={onSelectAllCategories}
                  className="rounded-md bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  All
                </button>
                <button
                  onClick={onClearCategories}
                  className="rounded-md bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  None
                </button>
              </div>
              <div className="space-y-1">
                {CATEGORIES.map((cat) => {
                  const checked = selectedCategories.has(cat.name);
                  const count = categoryCounts[cat.name] || 0;
                  return (
                    <label
                      key={cat.name}
                      className={`flex items-center justify-between rounded-lg px-2 py-1.5 cursor-pointer select-none transition ${
                        checked
                          ? 'bg-slate-800/75 text-slate-100'
                          : 'text-slate-400 hover:bg-slate-800/40'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleCategory(cat.name)}
                          className="sr-only"
                        />
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0 border border-white/20"
                          style={{
                            backgroundColor: checked ? cat.color : 'transparent',
                          }}
                        />
                        <span className="truncate text-xs">{cat.name}</span>
                      </span>
                      <span className="text-[11px] tabular-nums text-slate-400">
                        {count}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* MAP OVERLAYS & STYLE */}
        <div className="pb-2">
          <SectionHeader
            icon={MapIcon}
            title="Map & Display Layers"
            isOpen={sections.mapLayers}
            onToggle={() => toggleSection('mapLayers')}
          />
          {sections.mapLayers && (
            <div className="mt-2 space-y-3 text-xs">
              {/* Display Mode */}
              <div>
                <div className="mb-1 text-[11px] font-medium text-slate-400">
                  Marker Display
                </div>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-950/70 p-1">
                  <button
                    onClick={() => onChangeDisplayMode('dots')}
                    className={`rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
                      displayMode === 'dots'
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    News Dots
                  </button>
                  <button
                    onClick={() => onChangeDisplayMode('clusters')}
                    className={`rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
                      displayMode === 'clusters'
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    City Clusters
                  </button>
                </div>
              </div>

              {/* Color Dots By */}
              <div>
                <div className="mb-1 text-[11px] font-medium text-slate-400">
                  Color Dots By
                </div>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-950/70 p-1">
                  <button
                    onClick={() => onChangeColorBy('month')}
                    className={`rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
                      colorBy === 'month'
                        ? 'bg-sky-500 text-slate-950 shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Month
                  </button>
                  <button
                    onClick={() => onChangeColorBy('category')}
                    className={`rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
                      colorBy === 'category'
                        ? 'bg-sky-500 text-slate-950 shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Topic
                  </button>
                </div>
              </div>

              {/* Vector Overlay Toggles */}
              <div className="space-y-1">
                <div className="mb-1 text-[11px] font-medium text-slate-400">
                  Vector Overlays
                </div>
                {[
                  {
                    label: 'State & UT Borders (36)',
                    active: showStates,
                    toggle: onToggleStates,
                  },
                  {
                    label: 'District Borders (760)',
                    active: showDistricts,
                    toggle: onToggleDistricts,
                  },
                  {
                    label: 'State / UT Labels',
                    active: showLabels,
                    toggle: onToggleLabels,
                  },
                ].map((ov) => (
                  <button
                    key={ov.label}
                    onClick={ov.toggle}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-800/60 cursor-pointer"
                  >
                    <span className="text-xs text-slate-200">{ov.label}</span>
                    {ov.active ? (
                      <Eye className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                    )}
                  </button>
                ))}
              </div>

              {/* Base Map */}
              <div>
                <div className="mb-1 text-[11px] font-medium text-slate-400">
                  Base Map
                </div>
                <div className="space-y-1">
                  {BASEMAPS.map((bm) => (
                    <button
                      key={bm.id}
                      onClick={() => onChangeBasemap(bm.id)}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-left transition cursor-pointer ${
                        basemapId === bm.id
                          ? 'border-amber-400/70 bg-amber-500/10 text-amber-200'
                          : 'border-slate-800 bg-slate-950/40 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-medium">{bm.label}</div>
                      <div className="text-[10px] text-slate-400">{bm.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
