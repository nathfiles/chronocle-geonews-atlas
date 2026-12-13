import React, { useMemo, useState } from 'react';
import { Globe2, Search, X } from 'lucide-react';
import { MONTH_COLOR_MAP } from '../constants/layers';

export default function GlobalNewsModal({
  isOpen,
  onClose,
  items,
  selectedMonths,
  selectedSources,
}) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (selectedSources && !selectedSources.has(it.sourceType || 'Chronicle')) {
        return false;
      }
      if (!selectedMonths.has(it.month)) return false;
      if (!q) return true;
      return (
        it.question.toLowerCase().includes(q) ||
        it.answer.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q) ||
        (it.sourceType || '').toLowerCase().includes(q)
      );
    });
  }, [items, selectedMonths, selectedSources, query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[900] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="flex h-[82vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Globe2 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Non-Geographic & General Current Affairs
              </h3>
              <p className="text-xs text-slate-400">
                {filtered.length} abstract/general items (days, astronomy, medical studies) without a country pin
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-800 px-5 py-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search global news..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="custom-scroll flex-1 overflow-y-auto p-5 space-y-2.5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-800 bg-slate-950/55 p-3.5"
            >
              <div className="mb-1.5 flex items-center gap-2 text-[11px] text-slate-400">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: MONTH_COLOR_MAP[item.month] || '#38bdf8' }}
                />
                <span className="font-semibold text-slate-200">{item.month} 2026</span>
                <span>·</span>
                <span
                  className={
                    item.sourceType === 'PD'
                      ? 'font-semibold text-purple-300'
                      : 'font-semibold text-sky-300'
                  }
                >
                  {item.sourceType || 'Chronicle'}
                </span>
                <span>·</span>
                <span>{item.category}</span>
                <span>·</span>
                <span className="font-mono">#{item.num}</span>
              </div>
              <p className="text-sm text-slate-100">{item.question}</p>
              {item.answer && (
                <p className="mt-1.5 text-sm font-semibold text-amber-300">
                  {item.answer}
                </p>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="py-12 text-center text-sm text-slate-400">
              No global news items match the current month layers and search query.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
