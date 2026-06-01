import { Send } from 'lucide-react';
import Button from './Button';
import { REVIEWER_ROLES } from '../services/collaboration';

export default function RequestReviewPanel({
  open,
  reviewer,
  reviewLink,
  isSending,
  error,
  onChange,
  onSubmit,
  onCopy,
  onClose,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-5 py-8">
      <section className="w-full max-w-xl rounded-lg bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase text-emerald-700">Request Review</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-950">Invite a reviewer</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Send a private review link to a mentor, recruiter, faculty member, or peer.
            </p>
          </div>
          <button className="text-sm font-bold text-slate-500 hover:text-slate-950" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="mt-6 grid gap-4">
          <label className="block">
            <span className="text-sm font-bold text-slate-700">Reviewer Name</span>
            <input
              value={reviewer.reviewerName}
              onChange={(event) => onChange('reviewerName', event.target.value)}
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </label>
          <label className="block">
            <span className="text-sm font-bold text-slate-700">Reviewer Email</span>
            <input
              type="email"
              value={reviewer.reviewerEmail}
              onChange={(event) => onChange('reviewerEmail', event.target.value)}
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </label>
          <label className="block">
            <span className="text-sm font-bold text-slate-700">Reviewer Role</span>
            <select
              value={reviewer.reviewerRole}
              onChange={(event) => onChange('reviewerRole', event.target.value)}
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            >
              {REVIEWER_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </label>

          {error ? (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
              {error}
            </p>
          ) : null}

          {reviewLink ? (
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase text-slate-500">Review Link</p>
              <p className="mt-2 break-all text-sm font-semibold text-slate-950">{reviewLink}</p>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <Button onClick={onSubmit} disabled={isSending}>
              <Send className="h-4 w-4" aria-hidden="true" />
              {isSending ? 'Sending...' : 'Create Review Link'}
            </Button>
            <Button variant="ghost" onClick={onCopy} disabled={!reviewLink}>
              Copy Link
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
