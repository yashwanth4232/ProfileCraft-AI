import Button from './Button';

function inputLabel(section) {
  if (section === 'GitHub') return 'GitHub URL';
  if (section === 'LinkedIn') return 'LinkedIn URL';
  return section;
}

function shouldUseTextarea(section) {
  return ['Professional Summary', 'Projects', 'Experience', 'Education', 'Skills', 'Certifications'].includes(section);
}

export default function MissingFieldsForm({ missingSections, values, onChange, onRecalculate }) {
  if (!missingSections.length) return null;

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold text-slate-950">Complete Missing Information</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Add missing details manually to improve portfolio readiness.
      </p>

      <div className="mt-6 space-y-4">
        {missingSections.map((section) => (
          <label key={section} className="block">
            <span className="text-sm font-semibold text-slate-700">{inputLabel(section)}</span>
            {shouldUseTextarea(section) ? (
              <textarea
                className="mt-2 min-h-28 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                value={values[section] || ''}
                onChange={(event) => onChange(section, event.target.value)}
              />
            ) : (
              <input
                className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                value={values[section] || ''}
                onChange={(event) => onChange(section, event.target.value)}
              />
            )}
          </label>
        ))}
      </div>

      <Button className="mt-6" onClick={onRecalculate}>
        Recalculate Readiness Score
      </Button>
    </section>
  );
}
