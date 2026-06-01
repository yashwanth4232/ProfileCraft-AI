import {
  BrainCircuit,
  Code2,
  Download,
  FileUp,
  LayoutTemplate,
  MonitorSmartphone,
  Palette,
  Rocket,
} from 'lucide-react';
import GoogleSignInButton from '../components/GoogleSignInButton';
import Navbar from '../components/Navbar';

const features = [
  {
    title: 'AI Resume Analysis',
    description: 'Extract skills, projects, experience, and achievements from uploaded resumes.',
    icon: BrainCircuit,
  },
  {
    title: 'Portfolio Generation',
    description: 'Turn career details into a polished, structured portfolio website.',
    icon: LayoutTemplate,
  },
  {
    title: 'Live Portfolio Preview',
    description: 'Review generated sections and visual hierarchy before exporting.',
    icon: MonitorSmartphone,
  },
  {
    title: 'Download Source Code',
    description: 'Export clean frontend source files ready to customize and deploy.',
    icon: Code2,
  },
];

const steps = [
  { title: 'Upload Resume', icon: FileUp },
  { title: 'Choose Theme', icon: Palette },
  { title: 'Generate Portfolio', icon: Rocket },
  { title: 'Download & Deploy', icon: Download },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />

      <main>
        <section id="home" className="relative isolate overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_20%,rgba(45,212,191,0.22),transparent_34%),radial-gradient(circle_at_80%_10%,rgba(59,130,246,0.18),transparent_30%),linear-gradient(135deg,#020617_0%,#0f172a_48%,#111827_100%)]" />
          <div className="mx-auto grid min-h-[calc(100vh-73px)] max-w-7xl items-center gap-10 px-5 py-20 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
            <div className="max-w-3xl">
              <p className="mb-5 inline-flex rounded-lg border border-emerald-300/30 bg-emerald-300/10 px-4 py-2 text-sm font-semibold text-emerald-100">
                AI-powered portfolio generation
              </p>
              <h1 className="text-4xl font-bold leading-tight tracking-normal text-white sm:text-5xl lg:text-6xl">
                Build Your Professional Portfolio with AI
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300 sm:text-xl">
                Upload your resume and generate a stunning portfolio in minutes.
              </p>
              <div className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center">
                <GoogleSignInButton />
                <a
                  href="#features"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
                >
                  Explore Features
                </a>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-xl">
              <div className="rounded-lg border border-white/10 bg-white/10 p-5 shadow-2xl backdrop-blur">
                <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <p className="text-sm font-semibold text-emerald-200">Portfolio Builder</p>
                    <p className="text-xs text-slate-400">Resume intelligence active</p>
                  </div>
                  <span className="rounded-lg bg-emerald-300 px-3 py-1 text-xs font-bold text-slate-950">
                    Live
                  </span>
                </div>
                <div className="space-y-4">
                  {['Profile summary', 'Technical skills', 'Featured projects', 'Contact section'].map(
                    (item, index) => (
                      <div
                        key={item}
                        className="flex items-center gap-4 rounded-lg border border-white/10 bg-slate-950/60 p-4"
                      >
                        <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-400/15 text-sm font-bold text-emerald-200">
                          {index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-100">{item}</p>
                          <div className="mt-2 h-2 rounded-full bg-slate-700">
                            <div
                              className="h-2 rounded-full bg-emerald-300"
                              style={{ width: `${92 - index * 12}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="bg-slate-50 px-5 py-20 text-slate-950 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase text-emerald-700">Features</p>
              <h2 className="mt-3 text-3xl font-bold tracking-normal sm:text-4xl">
                Everything needed for phase-one portfolio creation
              </h2>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.title}
                    className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                  >
                    <span className="grid h-12 w-12 place-items-center rounded-lg bg-emerald-100 text-emerald-700">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 text-lg font-bold">{feature.title}</h3>
                    <p className="mt-3 text-sm leading-6 text-slate-600">{feature.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="bg-white px-5 py-20 text-slate-950 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase text-blue-700">How It Works</p>
              <h2 className="mt-3 text-3xl font-bold tracking-normal sm:text-4xl">
                From resume to deployable portfolio in four steps
              </h2>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-4">
              {steps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <article key={step.title} className="rounded-lg border border-slate-200 bg-slate-50 p-6">
                    <div className="flex items-center justify-between">
                      <span className="grid h-12 w-12 place-items-center rounded-lg bg-blue-100 text-blue-700">
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </span>
                      <span className="text-sm font-bold text-slate-400">0{index + 1}</span>
                    </div>
                    <h3 className="mt-6 text-lg font-bold">{step.title}</h3>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
