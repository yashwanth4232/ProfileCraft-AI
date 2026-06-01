import ThemeCard from './ThemeCard';
import { PORTFOLIO_THEMES } from '../data/portfolioThemes';

export default function ThemeSelector({ selectedTheme, onSelect }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <p className="text-sm font-bold uppercase text-emerald-700">Theme Selection</p>
        <h2 className="mt-2 text-xl font-bold text-slate-950">Choose a built-in portfolio theme</h2>
      </div>
      <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {PORTFOLIO_THEMES.map((theme) => (
          <ThemeCard
            key={theme.id}
            theme={theme}
            selected={selectedTheme === theme.id}
            onSelect={onSelect}
          />
        ))}
      </div>
    </section>
  );
}
