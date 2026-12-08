import { useState } from 'react';
import { formatDate, scaleWord } from '../lib/labels';
import type { Review, ReviewInput } from '../types';
import { ReviewForm } from './ReviewForm';
import { buttonStyles, Stars, Tag } from './ui';

interface Props {
  review: Review;
  isMine?: boolean;
  title?: React.ReactNode;
  onSave?: (input: ReviewInput) => Promise<void>;
  onDelete?: () => Promise<void>;
}

export function ReviewItem({ review, isMine, title, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (editing && onSave)
    return (
      <ReviewForm
        initial={review}
        submitLabel="Save changes"
        onCancel={() => setEditing(false)}
        onSubmit={async (input) => {
          await onSave(input);
          setEditing(false);
        }}
      />
    );

  const edited = review.updatedAt !== review.createdAt;
  return (
    <article className={`rounded-2xl border bg-white p-4 ${isMine ? 'border-illini-orange/60' : 'border-slate-200'}`}>
      {title}
      <header className="flex items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-slate-900">
            {review.username}
            {isMine && <span className="ml-2 rounded bg-orange-50 px-1.5 py-0.5 text-xs text-illini-orange-dark">You</span>}
          </p>
          <p className="text-xs text-slate-500">
            {formatDate(review.createdAt)}
            {edited && ' · edited'}
          </p>
        </div>
        <Stars value={review.rating} />
      </header>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Tag>Noise: {scaleWord('noise', review.noise)}</Tag>
        <Tag>Outlets: {scaleWord('outlets', review.outlets)}</Tag>
        <Tag>Wi-Fi: {scaleWord('wifi', review.wifi)}</Tag>
        <Tag>Seats: {scaleWord('seating', review.seating)}</Tag>
      </div>
      {review.body && <p className="mt-3 text-sm whitespace-pre-line text-slate-800">{review.body}</p>}

      {isMine && onSave && onDelete && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          {confirming ? (
            <>
              <span className="text-sm text-slate-700">Delete this review? This can’t be undone.</span>
              <button
                type="button"
                className={buttonStyles.danger}
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await onDelete();
                  } finally {
                    setDeleting(false);
                    setConfirming(false);
                  }
                }}
              >
                {deleting ? 'Deleting…' : 'Yes, delete'}
              </button>
              <button type="button" className={buttonStyles.secondary} onClick={() => setConfirming(false)}>
                Keep it
              </button>
            </>
          ) : (
            <>
              <button type="button" className={buttonStyles.ghost} onClick={() => setEditing(true)}>
                ✏️ Edit
              </button>
              <button type="button" className={`${buttonStyles.ghost} text-rose-700`} onClick={() => setConfirming(true)}>
                🗑 Delete
              </button>
            </>
          )}
        </div>
      )}
    </article>
  );
}
