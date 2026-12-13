import React from 'react';
import {
  Calendar,
  FileText,
  MapPin,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { CATEGORY_COLOR_MAP, MONTH_COLOR_MAP } from '../constants/layers';

const SCOPE_LABELS = {
  city: { label: 'City / Landmark', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  state: { label: 'State / UT', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  national: { label: 'National / HQ', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  international: { label: 'World / Bilateral', cls: 'bg-purple-500/15 text-purple-300 border-purple-500/30' },
};

export default function NewsDetailPanel({
  news,
  navItems,
  navIndex,
  isStateFallback,
  onSelectNews,
  onClose,
}) {
  if (!news) return null;

  const monthColor = MONTH_COLOR_MAP[news.month] || '#38bdf8';
  const catColor = CATEGORY_COLOR_MAP[news.category] || '#60a5fa';
  const scopeInfo = SCOPE_LABELS[news.scope] || SCOPE_LABELS.national;

  return (
    <aside className="absolute top-16 right-3 bottom-16 sm:bottom-3 z-[600] flex w-[360px] max-w-[calc(100vw-24px)] flex-col rounded-2xl border border-slate-700/80 bg-slate-900/94 shadow-2xl backdrop-blur-xl">
      {/* Top Location Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-amber-400">
            <MapPin className="h-4 w-4 shrink-0" />
            <span className="truncate font-display text-sm font-bold text-white">
              {news.locationName}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
            <span>
              {news.country && news.country !== 'India'
                ? news.country
                : `${news.state}, India`}
            </span>
            {news.baseLat != null && news.baseLng != null && (
              <>
                <span>·</span>
                <span className="font-mono text-[10.5px] text-slate-400">
                  {Math.abs(news.baseLat).toFixed(2)}° {news.baseLat >= 0 ? 'N' : 'S'},{' '}
                  {Math.abs(news.baseLng).toFixed(2)}° {news.baseLng >= 0 ? 'E' : 'W'}
                </span>
              </>
            )}
          </div>
        </div>
        <button
          onClick={onClose}
          title="Close news card"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Main News Content */}
      <div className="custom-scroll flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {/* Badges */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-100"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: monthColor }}
            />
            <Calendar className="h-3 w-3 text-slate-400" />
            {news.month} 2026
          </span>

          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${scopeInfo.cls}`}
          >
            {scopeInfo.label}
          </span>

          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
              news.sourceType === 'PD'
                ? 'border-purple-500/40 bg-purple-500/20 text-purple-200'
                : 'border-sky-500/35 bg-sky-500/15 text-sky-200'
            }`}
          >
            {news.sourceType || 'Chronicle'}
          </span>

          <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
            <Tag className="h-2.5 w-2.5" style={{ color: catColor }} />
            {news.category}
          </span>
        </div>

        {/* Question / Headline */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
          <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
            Current Affairs Dispatch
          </div>
          <p className="text-[14.5px] leading-relaxed font-medium text-slate-100">
            {news.question}
          </p>
        </div>

        {/* Answer / Key Fact */}
        {news.answer && (
          <div className="rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-500/12 to-sky-500/8 p-3.5">
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              Key Fact / Answer
            </div>
            <p className="text-[15px] font-semibold leading-snug text-white">
              {news.answer}
            </p>
          </div>
        )}

        {/* Source Meta */}
        <div className="flex items-center justify-between rounded-lg bg-slate-800/45 px-3 py-2 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-slate-400" />
            Source: <span className="text-slate-200 font-medium">{news.source}</span>
          </span>
          <span className="font-mono text-slate-300">Item #{news.num}</span>
        </div>

        {/* Same Location / State Navigator */}
        {navItems.length > 1 && (
          <div className="border-t border-slate-800 pt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {isStateFallback
                  ? `More in ${news.state}`
                  : `More at ${news.locationName}`}{' '}
                ({navIndex + 1}/{navItems.length})
              </span>
            </div>

            <div className="max-h-48 space-y-1.5 overflow-y-auto custom-scroll pr-1">
              {navItems.map((item) => {
                const active = item.id === news.id;
                const mCol = MONTH_COLOR_MAP[item.month] || '#38bdf8';
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelectNews(item)}
                    className={`w-full rounded-lg border px-2.5 py-2 text-left transition cursor-pointer ${
                      active
                        ? 'border-amber-400/60 bg-amber-500/12 text-white'
                        : 'border-slate-800/80 bg-slate-950/40 text-slate-300 hover:border-slate-700 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-slate-400 mb-0.5">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: mCol }}
                      />
                      <span>{item.month}</span>
                      <span>·</span>
                      <span
                        className={
                          item.sourceType === 'PD' ? 'text-purple-300' : 'text-sky-300'
                        }
                      >
                        {item.sourceType || 'Chronicle'}
                      </span>
                      <span>·</span>
                      <span>#{item.num}</span>
                      {isStateFallback && (
                        <>
                          <span>·</span>
                          <span className="truncate text-amber-300/90">
                            {item.locationName}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="text-xs leading-relaxed text-slate-100">
                      {item.question}
                    </div>
                    {item.answer && (
                      <div className="mt-1 text-[11.5px] font-semibold text-amber-300">
                        Ans: {item.answer}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
