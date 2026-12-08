import { useId, type ReactNode } from 'react';
import { BUSY_LABELS, BUSY_STYLES, SCALES, scaleWord, type Attribute } from '../lib/labels';
import type { BusyLevel } from '../types';

export function Stars({ value, size = 'sm', light = false }: { value: number | null; size?: 'sm' | 'lg'; light?: boolean }) {
  const cls = size === 'lg' ? 'text-xl' : 'text-sm';
  if (value == null) return <span className={`text-sm ${light ? 'text-blue-200' : 'text-slate-500'}`}>No ratings yet</span>;
  return (
    <span className={`inline-flex items-center gap-1 ${cls}`} aria-label={`${value} out of 5 stars`}>
      <span aria-hidden className="tracking-tight text-illini-orange">
        {'★'.repeat(Math.round(value))}
        <span className={light ? 'text-white/25' : 'text-slate-300'}>{'★'.repeat(5 - Math.round(value))}</span>
      </span>
      <span className={`font-semibold ${light ? 'text-white' : 'text-slate-800'}`}>{value.toFixed(1)}</span>
    </span>
  );
}

/** Keyboard-accessible 1–5 star picker (a radio group). */
export function StarInput({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold text-white">{label}</legend>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="relative cursor-pointer">
            <input
              type="radio"
              name={name}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={`block rounded-md px-0.5 text-3xl leading-none transition peer-focus-visible:outline-2 peer-focus-visible:outline-illini-orange ${
                n <= value ? 'text-illini-orange' : 'text-white/25 hover:text-orange-300'
              }`}
            >
              ★
            </span>
            <span className="sr-only">
              {n} star{n > 1 ? 's' : ''}
            </span>
          </label>
        ))}
        {value > 0 && <span className="ml-2 self-center text-sm text-blue-200">{value} / 5</span>}
      </div>
    </fieldset>
  );
}

/** Segmented 1–5 picker with plain-language labels (e.g. Silent … Loud). */
export function ScaleInput({ attr, value, onChange }: { attr: Attribute; value: number; onChange: (v: number) => void }) {
  const name = useId();
  const { label, words } = SCALES[attr];
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold text-white">{label}</legend>
      <div className="grid grid-cols-5 gap-1">
        {words.map((w, i) => (
          <label key={w} className="relative cursor-pointer">
            <input
              type="radio"
              name={name}
              value={i + 1}
              checked={value === i + 1}
              onChange={() => onChange(i + 1)}
              className="peer sr-only"
            />
            <span className="block rounded-lg border border-slate-200 bg-white px-1 py-2 text-center text-xs font-medium text-slate-700 transition peer-checked:border-sky-300 peer-checked:bg-sky-300 peer-checked:text-blue-950 peer-focus-visible:outline-2 peer-focus-visible:outline-illini-orange hover:border-slate-400">
              {w}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Meter({ attr, value }: { attr: Attribute; value: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-blue-200">{SCALES[attr].label}</span>
        <span className="font-semibold text-white">{scaleWord(attr, value)}</span>
      </div>
      <div
        className="mt-1 h-2 rounded-full bg-white/15"
        role="meter"
        aria-valuemin={1}
        aria-valuemax={5}
        aria-valuenow={value}
        aria-label={SCALES[attr].label}
      >
        <div className="h-2 rounded-full bg-sky-400" style={{ width: `${(value / 5) * 100}%` }} />
      </div>
    </div>
  );
}

export function BusyBadge({ level }: { level: BusyLevel }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${BUSY_STYLES[level]}`}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {BUSY_LABELS[level]}
    </span>
  );
}

export function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium whitespace-nowrap transition ${
        selected
          ? 'border-white bg-white text-illini-blue'
          : 'border-white/40 bg-transparent text-white hover:border-white'
      }`}
    >
      {children}
    </button>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs font-medium text-blue-100">{children}</span>;
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 p-8 text-slate-500">
      <span className="size-5 animate-spin rounded-full border-2 border-slate-300 border-t-illini-orange" aria-hidden />
      <span className="text-sm">{label}…</span>
    </div>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'error'; children: ReactNode }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : undefined}
      className={`rounded-xl border p-4 text-sm ${
        tone === 'error' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-slate-200 bg-white text-slate-700'
      }`}
    >
      {children}
    </div>
  );
}

export const buttonStyles = {
  primary:
    'inline-flex items-center justify-center gap-2 rounded-xl bg-illini-orange px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-illini-orange-dark disabled:cursor-not-allowed disabled:opacity-60',
  secondary:
    'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60',
  danger:
    'inline-flex items-center justify-center gap-2 rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-800 disabled:opacity-60',
  ghost: 'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-sky-300 hover:bg-white/10',
};
