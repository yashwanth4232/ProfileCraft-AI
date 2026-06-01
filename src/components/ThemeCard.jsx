import { CheckCircle2 } from 'lucide-react';

export default function ThemeCard({ theme, selected, onSelect }) {
  return (
    <button
      className={`rounded-lg border bg-white p-4 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${
        selected ? 'border-emerald-500 ring-2 ring-emerald-100' : 'border-slate-200'
      }`}
      onClick={() => onSelect(theme.id)}
    >
      <div
        className={`flex h-40 items-end rounded-lg p-4 ${theme.previewClass}`}
        aria-label={`${theme.name} preview screenshot placeholder`}
      >
        <div className="w-full rounded-lg bg-white/85 p-3 backdrop-blur">
          <div className="h-3 w-2/3 rounded-full bg-slate-900/70" />
          <div className="mt-3 grid grid-cols-3 gap-2">
            <span className="h-8 rounded bg-slate-900/15" />
            <span className="h-8 rounded bg-slate-900/15" />
            <span className="h-8 rounded bg-slate-900/15" />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-950">{theme.name}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">{theme.description}</p>
        </div>
        {selected ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" /> : null}
      </div>
    </button>
  );
}
