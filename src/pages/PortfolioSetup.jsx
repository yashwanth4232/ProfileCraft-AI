import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AssetUploader from '../components/AssetUploader';
import Button from '../components/Button';
import PortfolioProgress from '../components/PortfolioProgress';
import SocialLinksForm from '../components/SocialLinksForm';
import TestimonialsForm from '../components/TestimonialsForm';
import ThemeSelector from '../components/ThemeSelector';
import { PORTFOLIO_THEMES } from '../data/portfolioThemes';
import { updatePortfolioDraft } from '../services/portfolioDrafts';

function readSetupAccess(locationState) {
  if (locationState?.validationComplete && locationState?.requiredSectionsPresent) {
    return locationState;
  }

  try {
    const storedAccess = JSON.parse(sessionStorage.getItem('profilecraft:activeDraft'));
    if (storedAccess?.validationComplete && storedAccess?.requiredSectionsPresent) {
      return storedAccess;
    }
  } catch {
    return null;
  }

  return null;
}

function hasFiles(files) {
  return Array.isArray(files) && files.length > 0;
}

function hasSocialLinks(links) {
  return Object.values(links).some((value) => value.trim());
}

function calculateCompletenessScore(assets, testimonials, socialLinks) {
  const score =
    70 +
    (hasFiles(assets.profilePhoto) ? 10 : 0) +
    (hasFiles(assets.screenshots) ? 10 : 0) +
    (hasFiles(assets.certificates) ? 3 : 0) +
    (testimonials.entries.length || hasFiles(testimonials.files) ? 3 : 0) +
    (hasFiles(assets.caseStudies) ? 2 : 0) +
    (hasSocialLinks(socialLinks) ? 2 : 0);

  return Math.min(score, 100);
}

function selectedThemeName(selectedTheme) {
  return PORTFOLIO_THEMES.find((theme) => theme.id === selectedTheme)?.name || 'Not selected';
}

function uploadedAssetSummary(assets, testimonials) {
  return [
    ['Profile Photo', assets.profilePhoto.length],
    ['Project Screenshots', assets.screenshots.length],
    ['Certificates', assets.certificates.length],
    ['Testimonials Files', testimonials.files.length],
    ['Case Studies', assets.caseStudies.length],
  ].filter(([, count]) => count > 0);
}

export default function PortfolioSetup() {
  const location = useLocation();
  const navigate = useNavigate();
  const setupAccess = readSetupAccess(location.state);
  const [selectedTheme, setSelectedTheme] = useState('ai-professional');
  const [assets, setAssets] = useState({
    profilePhoto: [],
    screenshots: [],
    certificates: [],
    caseStudies: [],
  });
  const [testimonials, setTestimonials] = useState({
    files: [],
    entries: [],
  });
  const [socialLinks, setSocialLinks] = useState({
    github: '',
    linkedIn: '',
    portfolioUrl: '',
    behance: '',
    dribbble: '',
    personalWebsite: '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const completenessScore = useMemo(
    () => calculateCompletenessScore(assets, testimonials, socialLinks),
    [assets, testimonials, socialLinks],
  );

  const assetSummary = useMemo(() => uploadedAssetSummary(assets, testimonials), [assets, testimonials]);
  const socialSummary = useMemo(
    () => Object.entries(socialLinks).filter(([, value]) => value.trim()),
    [socialLinks],
  );

  if (!setupAccess) {
    return <Navigate to="/portfolio/create" replace />;
  }

  const updateAssets = (field, files) => {
    setAssets((currentAssets) => ({
      ...currentAssets,
      [field]: files,
    }));
  };

  const updateSocialLink = (field, value) => {
    setSocialLinks((currentLinks) => ({
      ...currentLinks,
      [field]: value,
    }));
  };

  const handleGenerate = async () => {
    setError('');
    setIsSaving(true);

    const setupData = {
      selectedTheme,
      profilePhoto: assets.profilePhoto,
      screenshots: assets.screenshots,
      certificates: assets.certificates,
      testimonials,
      caseStudies: assets.caseStudies,
      socialLinks,
      completenessScore,
    };

    try {
      await updatePortfolioDraft(setupAccess.draftId, setupData);
      sessionStorage.setItem(
        'profilecraft:generationDraft',
        JSON.stringify({
          draftId: setupAccess.draftId,
          selectedTheme,
          completenessScore,
          setupComplete: true,
        }),
      );
      navigate('/portfolio/generate');
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-6 lg:px-8">
          <Link
            to="/portfolio/create"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-slate-950"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Resume Upload
          </Link>
          <span className="text-sm font-bold text-emerald-700">ProfileCraft AI</span>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-sm font-bold uppercase text-emerald-700">Portfolio Setup</p>
          <h1 className="mt-3 text-3xl font-bold tracking-normal sm:text-4xl">Customize Your Portfolio</h1>
          <p className="mt-3 text-lg text-slate-600">
            Choose a style and enhance your portfolio before generation.
          </p>
        </div>

        <div className="mt-8 grid gap-6">
          <PortfolioProgress score={completenessScore} />
          <ThemeSelector selectedTheme={selectedTheme} onSelect={setSelectedTheme} />

          <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-950">Enhance Your Portfolio</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Upload additional assets to make your portfolio richer and more professional.
            </p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <AssetUploader
                label="Profile Photo"
                description="Accepted formats: JPG and PNG."
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                files={assets.profilePhoto}
                onChange={(files) => updateAssets('profilePhoto', files)}
              />
              <AssetUploader
                label="Project Screenshots"
                description="Upload multiple screenshots for project case sections."
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                multiple
                files={assets.screenshots}
                onChange={(files) => updateAssets('screenshots', files)}
              />
              <AssetUploader
                label="Certificates"
                description="Accepted formats: PDF, JPG, and PNG."
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                multiple
                files={assets.certificates}
                onChange={(files) => updateAssets('certificates', files)}
              />
              <AssetUploader
                label="Testimonials"
                description="Upload a text file or add testimonials manually below."
                accept=".txt,text/plain"
                multiple
                files={testimonials.files}
                onChange={(files) => setTestimonials((current) => ({ ...current, files }))}
              />
              <AssetUploader
                label="Case Studies"
                description="Accepted formats: PDF and DOCX."
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                multiple
                files={assets.caseStudies}
                onChange={(files) => updateAssets('caseStudies', files)}
              />
            </div>
          </section>

          <TestimonialsForm
            testimonials={testimonials.entries}
            onAdd={(testimonial) =>
              setTestimonials((current) => ({
                ...current,
                entries: [...current.entries, testimonial],
              }))
            }
          />

          <SocialLinksForm links={socialLinks} onChange={updateSocialLink} />

          <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-950">Review Setup</h2>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm font-bold text-slate-500">Selected Theme</p>
                <p className="mt-2 font-semibold text-slate-950">{selectedThemeName(selectedTheme)}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm font-bold text-slate-500">Uploaded Assets</p>
                <p className="mt-2 text-sm text-slate-700">
                  {assetSummary.length
                    ? assetSummary.map(([label, count]) => `${label}: ${count}`).join(', ')
                    : 'No optional assets uploaded'}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm font-bold text-slate-500">Added Testimonials</p>
                <p className="mt-2 text-sm text-slate-700">
                  {testimonials.entries.length
                    ? `${testimonials.entries.length} manual testimonial(s)`
                    : 'No manual testimonials added'}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm font-bold text-slate-500">Social Links</p>
                <p className="mt-2 text-sm text-slate-700">
                  {socialSummary.length ? socialSummary.map(([field]) => field).join(', ') : 'No links added'}
                </p>
              </div>
            </div>

            {error ? (
              <p className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
                {error}
              </p>
            ) : null}

            <Button className="mt-6" onClick={handleGenerate} disabled={isSaving}>
              Generate Portfolio
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </section>
        </div>
      </section>
    </main>
  );
}
