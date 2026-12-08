import { useState, type FormEvent } from 'react';
import { ApiError } from '../lib/api';
import type { ReviewInput } from '../types';
import { buttonStyles, ScaleInput, StarInput } from './ui';

const EMPTY: ReviewInput = { rating: 0, noise: 0, outlets: 0, wifi: 0, seating: 0, body: '' };
const MAX = 2000;

interface Props {
  initial?: ReviewInput;
  submitLabel: string;
  onSubmit: (input: ReviewInput) => Promise<void>;
  onCancel?: () => void;
}

export function ReviewForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [v, setV] = useState<ReviewInput>(initial ?? EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<ReviewInput>) => setV((prev) => ({ ...prev, ...patch }));

  const missing = (['rating', 'noise', 'outlets', 'wifi', 'seating'] as const).filter((k) => v[k] === 0);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (missing.length) {
      setError('Please answer every rating question before posting.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({ ...v, body: v.body.trim() });
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-blue-800 bg-blue-900 p-4" noValidate>
      <StarInput label="Overall rating" value={v.rating} onChange={(rating) => set({ rating })} />
      <ScaleInput attr="noise" value={v.noise} onChange={(noise) => set({ noise })} />
      <ScaleInput attr="outlets" value={v.outlets} onChange={(outlets) => set({ outlets })} />
      <ScaleInput attr="wifi" value={v.wifi} onChange={(wifi) => set({ wifi })} />
      <ScaleInput attr="seating" value={v.seating} onChange={(seating) => set({ seating })} />
      <div>
        <label htmlFor="review-body" className="mb-1 block text-sm font-semibold text-white">
          Your review <span className="font-normal text-blue-200">(optional)</span>
        </label>
        <textarea
          id="review-body"
          rows={4}
          maxLength={MAX}
          value={v.body}
          onChange={(e) => set({ body: e.target.value })}
          placeholder="What's it like to study here? Best floor, best time to go, tips…"
          className="w-full rounded-xl border border-slate-300 bg-white p-3 text-base text-slate-900 focus:border-illini-blue focus:outline-none sm:text-sm"
          aria-describedby="review-count"
        />
        <p id="review-count" className="text-right text-xs text-blue-200">
          {v.body.length} / {MAX}
        </p>
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" className={buttonStyles.primary} disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className={buttonStyles.secondary} onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
