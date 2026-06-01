import { useEffect, useMemo, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import PageLoading from '../components/PageLoading';
import PortfolioRenderer from '../components/PortfolioRenderer';
import { getPublishedPortfolio, recordPortfolioView } from '../services/publishing';
import { portfolioName } from '../utils/formatters';

function visitorId() {
  const storageKey = 'profilecraft:visitorId';
  const existing = localStorage.getItem(storageKey);
  if (existing) return existing;

  const created = window.crypto?.randomUUID ? window.crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
  localStorage.setItem(storageKey, created);
  return created;
}

function updateMeta(name, content) {
  let tag = document.querySelector(`meta[name="${name}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute('name', name);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export default function PublicPortfolio() {
  const { portfolioId } = useParams();
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const originalTitle = document.title;
    const originalDescription = document.querySelector('meta[name="description"]')?.getAttribute('content') || '';
    const originalKeywords = document.querySelector('meta[name="keywords"]')?.getAttribute('content') || '';

    return () => {
      document.title = originalTitle;
      updateMeta('description', originalDescription);
      updateMeta('keywords', originalKeywords);
    };
  }, []);

  useEffect(() => {
    async function loadPublishedPortfolio() {
      try {
        const published = await getPublishedPortfolio(portfolioId);
        if (!['public', 'unlisted'].includes(published.visibility)) {
          setNotFound(true);
          return;
        }

        setPortfolio(published);
        const id = visitorId();
        const seenKey = `profilecraft:viewed:${published.id}`;
        const isNewVisitor = localStorage.getItem(seenKey) !== id;
        localStorage.setItem(seenKey, id);
        await recordPortfolioView(published.id, id, isNewVisitor);
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    }

    loadPublishedPortfolio();
  }, [portfolioId]);

  const seo = useMemo(() => {
    if (!portfolio) return null;

    const name = portfolioName(portfolio);
    const headline = portfolio.publishedPortfolioData?.hero?.headline || portfolio.portfolioData?.hero?.headline || '';
    const summary =
      portfolio.publishedPortfolioData?.hero?.subheadline ||
      portfolio.portfolioData?.hero?.subheadline ||
      'Professional portfolio built with ProfileCraft AI.';

    return {
      title: `${name} | ${headline || 'Professional Portfolio'}`,
      description: summary,
      keywords: [name, headline, 'portfolio', 'ProfileCraft AI'].filter(Boolean).join(', '),
    };
  }, [portfolio]);

  useEffect(() => {
    if (!seo) return;

    document.title = seo.title;
    updateMeta('description', seo.description);
    updateMeta('keywords', seo.keywords);
  }, [seo]);

  if (loading) {
    return <PageLoading label="Loading Portfolio..." />;
  }

  if (notFound || !portfolio) {
    return <Navigate to="/404" replace />;
  }

  const publicPortfolio = {
    ...portfolio,
    portfolioData: portfolio.publishedPortfolioData || portfolio.portfolioData,
    generatedContent: portfolio.publishedGeneratedContent || portfolio.generatedContent,
    theme: portfolio.publishedTheme || portfolio.theme,
  };

  return (
    <main className="min-h-screen bg-white">
      <PortfolioRenderer portfolio={publicPortfolio} />
    </main>
  );
}
