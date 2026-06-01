import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import AnalysisResults from '../components/AnalysisResults';
import Button from '../components/Button';
import LoadingAnalysis from '../components/LoadingAnalysis';
import MissingFieldsForm from '../components/MissingFieldsForm';
import ResumeUploader from '../components/ResumeUploader';
import { analyzeResumeFile } from '../services/resumeApi';
import { savePortfolioDraft, updatePortfolioDraft } from '../services/portfolioDrafts';
import useAuth from '../hooks/useAuth';
import { validateResumeText } from '../utils/resumeValidation';

export default function CreatePortfolio() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [manualFields, setManualFields] = useState({});
  const [analysis, setAnalysis] = useState(null);
  const [draftId, setDraftId] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [isSavingManualData, setIsSavingManualData] = useState(false);

  const missingFormSections = useMemo(() => analysis?.missingSections || [], [analysis]);

  const persistDraft = async (nextAnalysis, nextManualFields = manualFields) => {
    const draft = {
      userId: user.uid,
      resumeFileName: file.name,
      resumeText,
      readinessScore: nextAnalysis.readinessScore,
      missingSections: nextAnalysis.missingSections,
      manualFields: nextManualFields,
    };

    if (draftId) {
      await updatePortfolioDraft(draftId, draft);
      return draftId;
    }

    const savedDraftId = await savePortfolioDraft(draft);
    setDraftId(savedDraftId);
    return savedDraftId;
  };

  const handleFileSelect = async (selectedFile) => {
    setFile(selectedFile);
    setResumeText('');
    setManualFields({});
    setAnalysis(null);
    setDraftId('');
    setError('');
    setIsAnalyzing(true);

    try {
      const result = await analyzeResumeFile(selectedFile);
      const extractedText = result.resumeText || '';
      const nextAnalysis = validateResumeText(extractedText);

      setResumeText(extractedText);
      setAnalysis(nextAnalysis);

      const draft = {
        userId: user.uid,
        resumeFileName: selectedFile.name,
        resumeText: extractedText,
        readinessScore: nextAnalysis.readinessScore,
        missingSections: nextAnalysis.missingSections,
        manualFields: {},
      };
      const savedDraftId = await savePortfolioDraft(draft);
      setDraftId(savedDraftId);
    } catch (analysisError) {
      setError(analysisError.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleManualFieldChange = (section, value) => {
    setManualFields((currentFields) => ({
      ...currentFields,
      [section]: value,
    }));
  };

  const handleRecalculate = async () => {
    if (!resumeText) return;

    setError('');
    setIsSavingManualData(true);

    try {
      const nextAnalysis = validateResumeText(resumeText, manualFields);
      setAnalysis(nextAnalysis);
      await persistDraft(nextAnalysis, manualFields);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setIsSavingManualData(false);
    }
  };

  const handleContinue = async () => {
    if (!analysis?.canContinue) return;

    setError('');
    setIsSavingManualData(true);

    try {
      const activeDraftId = await persistDraft(analysis, manualFields);
      const setupAccess = {
        draftId: activeDraftId,
        resumeFileName: file.name,
        readinessScore: analysis.readinessScore,
        validationComplete: true,
        requiredSectionsPresent: true,
      };

      sessionStorage.setItem('profilecraft:activeDraft', JSON.stringify(setupAccess));
      navigate('/portfolio/setup', { state: setupAccess });
    } catch (continueError) {
      setError(continueError.message);
    } finally {
      setIsSavingManualData(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-6 lg:px-8">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-slate-950"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Dashboard
          </Link>
          <span className="text-sm font-bold text-emerald-700">ProfileCraft AI</span>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-sm font-bold uppercase text-emerald-700">Create Portfolio</p>
          <h1 className="mt-3 text-3xl font-bold tracking-normal sm:text-4xl">Upload Your Resume</h1>
          <p className="mt-3 text-lg text-slate-600">
            Upload your resume to generate a professional portfolio.
          </p>
        </div>

        <div className="mt-8 grid gap-6">
          <ResumeUploader file={file} onFileSelect={handleFileSelect} disabled={isAnalyzing} />

          {isAnalyzing ? <LoadingAnalysis /> : null}

          {error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
              {error}
            </div>
          ) : null}

          <AnalysisResults analysis={analysis} />

          {analysis?.missingSections.length ? (
            <MissingFieldsForm
              missingSections={missingFormSections}
              values={manualFields}
              onChange={handleManualFieldChange}
              onRecalculate={handleRecalculate}
            />
          ) : null}

          {analysis ? (
            <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              {!analysis.canContinue ? (
                <p className="mb-4 rounded-lg bg-amber-50 p-4 text-sm font-medium text-amber-900">
                  Please complete the missing required sections before generating a portfolio.
                </p>
              ) : null}
              <Button disabled={!analysis.canContinue || isSavingManualData} onClick={handleContinue}>
                Continue to Portfolio Setup
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </section>
          ) : null}
        </div>
      </section>
    </main>
  );
}
