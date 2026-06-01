const socialFields = [
  ['github', 'GitHub'],
  ['linkedIn', 'LinkedIn'],
  ['portfolioUrl', 'Portfolio URL'],
  ['behance', 'Behance'],
  ['dribbble', 'Dribbble'],
  ['personalWebsite', 'Personal Website'],
];

export default function SocialLinksForm({ links, onChange }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold text-slate-950">Additional Links</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {socialFields.map(([field, label]) => (
          <label key={field} className="block">
            <span className="text-sm font-semibold text-slate-700">{label}</span>
            <input
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              value={links[field] || ''}
              onChange={(event) => onChange(field, event.target.value)}
              placeholder="https://"
            />
          </label>
        ))}
      </div>
    </section>
  );
}
