import { BrainCircuit, Download, Sparkles } from 'lucide-react';
import Button from './Button';

const TARGET_ROLES = [
  'AI Engineer',
  'ML Engineer',
  'Data Scientist',
  'Software Engineer',
  'GenAI Engineer',
];

const categoryLabels = {
  professionalism: 'Professionalism',
  technicalDepth: 'Technical Depth',
  projectQuality: 'Project Quality',
  recruiterAppeal: 'Recruiter Appeal',
  completeness: 'Completeness',
  personalBranding: 'Personal Branding',
};

function ScoreCard({ label, value, suffix = '/100' }) {
  return (
    <article className="rounded-lg bg-slate-50 p-4">
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-slate-950">
        {value || 0}
        <span className="text-base text-slate-500">{suffix}</span>
      </p>
    </article>
  );
}

function ListBlock({ title, items }) {
  return (
    <section className="rounded-lg bg-slate-50 p-4">
      <h3 className="font-bold text-slate-950">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-700">
        {(items?.length ? items : ['No items available yet.']).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export default function PortfolioAdvisorPanel({
  analysis,
  targetRole,
  isAnalyzing,
  isImproving,
  advisorError,
  onTargetRoleChange,
  onAnalyze,
  onImprove,
  onDownloadReport,
}) {
  const categories = analysis?.categoryScores || {};

  return (
    <section className="mx-auto max-w-7xl px-5 pb-6 sm:px-8">
      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-bold uppercase text-emerald-700">AI Portfolio Coach</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-950">Portfolio Insights</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Analyze this portfolio for recruiter appeal, ATS readiness, role fit, and skill gaps.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="text-sm font-bold text-slate-700">
              Target Role
              <select
                value={targetRole}
                onChange={(event) => onTargetRoleChange(event.target.value)}
                className="mt-2 h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              >
                {TARGET_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </label>
            <Button onClick={onAnalyze} disabled={isAnalyzing}>
              <BrainCircuit className="h-4 w-4" aria-hidden="true" />
              {isAnalyzing ? 'Analyzing...' : 'Analyze Portfolio'}
            </Button>
          </div>
        </div>

        {advisorError ? (
          <p className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
            {advisorError}
          </p>
        ) : null}

        {analysis ? (
          <div className="mt-6 grid gap-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <ScoreCard label="Overall Score" value={analysis.portfolioScore} />
              <ScoreCard label="ATS Score" value={analysis.atsScore} />
              <ScoreCard label={`${analysis.targetRole || targetRole} Match`} value={analysis.roleMatchScore} suffix="%" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(categoryLabels).map(([key, label]) => (
                <ScoreCard key={key} label={label} value={categories[key]} />
              ))}
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <ListBlock title="Your Portfolio Strengths" items={analysis.strengths} />
              <ListBlock title="Recommendations" items={analysis.recommendations} />
              <ListBlock title="ATS Suggestions" items={analysis.atsSuggestions} />
              <ListBlock title="Missing Skills" items={analysis.missingSkills} />
            </div>

            <div className="flex flex-wrap gap-3">
              <Button variant="ghost" onClick={() => onImprove('about')} disabled={isImproving}>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Improve About Section
              </Button>
              <Button variant="ghost" onClick={() => onImprove('projects')} disabled={isImproving}>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Improve Project Descriptions
              </Button>
              <Button variant="ghost" onClick={() => onImprove('skills')} disabled={isImproving}>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Improve Skills Section
              </Button>
              <Button onClick={onDownloadReport}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Download PDF Report
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
