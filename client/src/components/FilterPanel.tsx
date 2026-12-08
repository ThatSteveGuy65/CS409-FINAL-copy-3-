import { useState } from 'react';
import { CATEGORY_EMOJI, CATEGORY_LABELS, humanize, SCALES, SCENERY_OPTIONS, SEATING_OPTIONS, SORT_LABELS } from '../lib/labels';
import type { Category, Filters, SortKey } from '../types';
import { Chip } from './ui';

interface Props {
  filters: Filters;
  setFilters: (patch: Partial<Filters>) => void;
  clearFilters: () => void;
  activeCount: number;
  hasLocation: boolean;
  locationStatus: string;
  requestLocation: () => void;
}

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export function FilterPanel({ filters, setFilters, clearFilters, activeCount, hasLocation, locationStatus, requestLocation }: Props) {
  const [open, setOpen] = useState(false);

  const nearMe = () => {
    if (!hasLocation) requestLocation();
    setFilters({ sort: filters.sort === 'distance' ? 'recommended' : 'distance' });
  };

  return (
    <section aria-label="Search and filters" className="space-y-3 border-b border-slate-200 bg-white p-4">
      <div className="relative">
        <label htmlFor="spot-search" className="sr-only">
          Search study spots
        </label>
        <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400">
          🔍
        </span>
        <input
          id="spot-search"
          type="search"
          value={filters.q}
          onChange={(e) => setFilters({ q: e.target.value })}
          placeholder="Search by name, vibe, or feature…"
          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-10 text-base placeholder:text-slate-400 focus:border-illini-blue focus:outline-none sm:text-sm"
        />
      </div>

      {/* Quick filters: the most common needs, one tap each */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Quick filters">
        <Chip selected={filters.noiseMax === 2} onClick={() => setFilters({ noiseMax: filters.noiseMax === 2 ? undefined : 2 })}>
          🤫 Quiet
        </Chip>
        <Chip selected={filters.outletsMin === 4} onClick={() => setFilters({ outletsMin: filters.outletsMin === 4 ? undefined : 4 })}>
          🔌 Outlets
        </Chip>
        <Chip selected={filters.wifiMin === 4} onClick={() => setFilters({ wifiMin: filters.wifiMin === 4 ? undefined : 4 })}>
          📶 Strong Wi-Fi
        </Chip>
        <Chip
          selected={filters.busyMax === 'moderate'}
          onClick={() => setFilters({ busyMax: filters.busyMax ? undefined : 'moderate' })}
        >
          🪑 Less busy (sample)
        </Chip>
        <Chip selected={filters.sort === 'distance'} onClick={nearMe}>
          📍 Near me
        </Chip>
      </div>
      {locationStatus === 'denied' && (
        <p className="text-xs text-rose-700">Location access is blocked. Allow it in your browser settings to sort by distance.</p>
      )}
      {locationStatus === 'locating' && <p className="text-xs text-slate-500">Finding your location…</p>}

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="more-filters"
          className="inline-flex items-center gap-1 rounded-lg py-1 text-sm font-semibold text-illini-blue hover:underline"
        >
          {open ? 'Hide filters' : 'More filters'}
          {activeCount > 0 && (
            <span className="rounded-full bg-illini-orange px-1.5 text-xs text-white">{activeCount}</span>
          )}
          <span aria-hidden>{open ? '▴' : '▾'}</span>
        </button>
        <div className="flex items-center gap-2">
          {(activeCount > 0 || filters.q) && (
            <button type="button" onClick={clearFilters} className="text-sm text-slate-600 underline hover:text-slate-900">
              Clear all
            </button>
          )}
          <label htmlFor="sort" className="sr-only">
            Sort by
          </label>
          <select
            id="sort"
            value={filters.sort}
            onChange={(e) => {
              const sort = e.target.value as SortKey;
              if (sort === 'distance' && !hasLocation) requestLocation();
              setFilters({ sort });
            }}
            className="rounded-lg border border-slate-300 bg-white py-1.5 pr-7 pl-2 text-sm"
          >
            {Object.entries(SORT_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      {open && (
        <div id="more-filters" className="space-y-4 pt-1">
          <FilterGroup label="Type of place">
            {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => (
              <Chip key={c} selected={filters.category.includes(c)} onClick={() => setFilters({ category: toggle(filters.category, c) })}>
                {CATEGORY_EMOJI[c]} {CATEGORY_LABELS[c]}
              </Chip>
            ))}
          </FilterGroup>

          <LevelSelect
            id="noiseMax"
            label="Noise: at most"
            words={SCALES.noise.words}
            value={filters.noiseMax}
            onChange={(v) => setFilters({ noiseMax: v })}
          />
          <LevelSelect
            id="outletsMin"
            label="Outlets: at least"
            words={SCALES.outlets.words}
            value={filters.outletsMin}
            onChange={(v) => setFilters({ outletsMin: v })}
          />
          <LevelSelect
            id="wifiMin"
            label="Wi-Fi: at least"
            words={SCALES.wifi.words}
            value={filters.wifiMin}
            onChange={(v) => setFilters({ wifiMin: v })}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ratingMin" className="mb-1 block text-sm font-semibold text-slate-800">
                Rating
              </label>
              <select
                id="ratingMin"
                value={filters.ratingMin ?? ''}
                onChange={(e) => setFilters({ ratingMin: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm"
              >
                <option value="">Any</option>
                <option value="3">3★ and up</option>
                <option value="4">4★ and up</option>
                <option value="4.5">4.5★ and up</option>
              </select>
            </div>
            <div>
              <label htmlFor="maxWalkMin" className="mb-1 block text-sm font-semibold text-slate-800">
                Walking distance
              </label>
              <select
                id="maxWalkMin"
                value={filters.maxWalkMin ?? ''}
                onChange={(e) => {
                  if (!hasLocation) requestLocation();
                  setFilters({ maxWalkMin: e.target.value ? Number(e.target.value) : undefined });
                }}
                className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm"
              >
                <option value="">Any distance</option>
                <option value="5">Within 5 min</option>
                <option value="10">Within 10 min</option>
                <option value="15">Within 15 min</option>
                <option value="20">Within 20 min</option>
              </select>
            </div>
          </div>

          <FilterGroup label="Seating">
            {SEATING_OPTIONS.map((s) => (
              <Chip key={s} selected={filters.seating.includes(s)} onClick={() => setFilters({ seating: toggle(filters.seating, s) })}>
                {humanize(s)}
              </Chip>
            ))}
          </FilterGroup>

          <FilterGroup label="Scenery & vibe">
            {SCENERY_OPTIONS.map((s) => (
              <Chip key={s} selected={filters.scenery.includes(s)} onClick={() => setFilters({ scenery: toggle(filters.scenery, s) })}>
                {humanize(s)}
              </Chip>
            ))}
          </FilterGroup>
        </div>
      )}
    </section>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 text-sm font-semibold text-slate-800">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function LevelSelect({
  id,
  label,
  words,
  value,
  onChange,
}: {
  id: string;
  label: string;
  words: readonly string[];
  value?: number;
  onChange: (v?: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="text-sm font-semibold text-slate-800">
        {label}
      </label>
      <select
        id={id}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
        className="w-40 rounded-lg border border-slate-300 bg-white p-2 text-sm"
      >
        <option value="">Any</option>
        {words.map((w, i) => (
          <option key={w} value={i + 1}>
            {w}
          </option>
        ))}
      </select>
    </div>
  );
}
