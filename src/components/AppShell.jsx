import AppFooter from './AppFooter';

export default function AppShell({ children }) {
  return (
    <div className="min-h-screen bg-slate-100">
      {children}
      <AppFooter />
    </div>
  );
}
