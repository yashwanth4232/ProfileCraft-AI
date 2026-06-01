import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import GenerationLoader from '../components/GenerationLoader';
import { GENERATION_STEPS } from '../data/generationSteps';
import { generatePortfolioContent } from '../services/generationApi';
import { saveGeneratedPortfolio } from '../services/generatedPortfolios';
import { getPortfolioDraft } from '../services/portfolioDrafts';
import useAuth from '../hooks/useAuth';

function readGenerationDraft() {
  try {
    const draft = JSON.parse(sessionStorage.getItem('profilecraft:generationDraft'));
    return draft?.setupComplete && draft?.draftId ? draft : null;
  } catch {
    return null;
  }
}

function draftAssets(draft) {
  return {
    profilePhoto: draft.profilePhoto || [],
    screenshots: draft.screenshots || [],
    certificates: draft.certificates || [],
    caseStudies: draft.caseStudies || [],
  };
}

export default function PortfolioGenerate() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [generationDraft] = useState(() => readGenerationDraft());
  const startedRef = useRef(false);
  const [activeStep, setActiveStep] = useState(0);
  const [progress, setProgress] = useState(8);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!generationDraft || startedRef.current) return undefined;

    startedRef.current = true;
    setError('');
    setActiveStep(0);
    setProgress(8);

    const progressTimer = window.setInterval(() => {
      setActiveStep((currentStep) => Math.min(currentStep + 1, GENERATION_STEPS.length - 1));
      setProgress((currentProgress) => Math.min(currentProgress + 13, 94));
    }, 900);

    async function generatePortfolio() {
      try {
        const draft = await getPortfolioDraft(generationDraft.draftId);
        const generation = await generatePortfolioContent(draft);
        const portfolio = {
          userId: user.uid,
          theme: draft.selectedTheme,
          portfolioData: generation.portfolioData,
          generatedContent: generation.generatedContent,
          assets: draftAssets(draft),
          testimonials: draft.testimonials || { files: [], entries: [] },
          socialLinks: draft.socialLinks || {},
          sourceDraftId: draft.id,
          sourceDraft: draft,
          model: generation.model,
        };
        const portfolioId = await saveGeneratedPortfolio(portfolio);

        setActiveStep(GENERATION_STEPS.length - 1);
        setProgress(100);
        sessionStorage.setItem(
          'profilecraft:lastGeneratedPortfolio',
          JSON.stringify({ portfolioId, sourceDraftId: draft.id }),
        );
        navigate(`/portfolio/preview/${portfolioId}`);
      } catch (generationError) {
        setError(generationError.message || 'Portfolio generation failed.');
        startedRef.current = false;
      } finally {
        window.clearInterval(progressTimer);
      }
    }

    generatePortfolio();

    return () => window.clearInterval(progressTimer);
  }, [generationDraft, navigate, retryKey, user.uid]);

  if (!generationDraft) {
    return <Navigate to="/portfolio/setup" replace />;
  }

  if (error) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 px-5 text-slate-950">
        <section className="w-full max-w-xl rounded-lg border border-red-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-3xl font-bold tracking-normal">Portfolio generation failed.</h1>
          <p className="mt-3 text-sm leading-6 text-red-700">{error}</p>
          <Button className="mt-6" onClick={() => setRetryKey((key) => key + 1)}>
            Retry
          </Button>
        </section>
      </main>
    );
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-5 py-10 text-slate-950">
      <GenerationLoader activeStep={activeStep} progress={progress} />
    </main>
  );
}
