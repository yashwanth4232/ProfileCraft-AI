export default function Button({ children, className = '', variant = 'primary', ...props }) {
  const variants = {
    primary:
      'bg-emerald-400 text-slate-950 shadow-glow hover:bg-emerald-300 focus-visible:outline-emerald-200',
    secondary:
      'border border-white/15 bg-white/10 text-white hover:bg-white/15 focus-visible:outline-white',
    export:
      'bg-[#10B981] text-white hover:bg-[#059669] focus-visible:outline-[#10B981]',
    ghost: 'text-slate-700 hover:bg-slate-100 focus-visible:outline-slate-300',
  };

  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
