import { useState } from 'react';
import { generatePortfolioContent } from '../services/generationApi';
import { updateGeneratedPortfolio } from '../services/generatedPortfolios';
import useNotifications from './useNotifications';

export default function usePortfolioRegeneration() {
  const { notify } = useNotifications();
  const [isRegenerating, setIsRegenerating] = useState(false);

  const regeneratePortfolio = async (portfolio) => {
    if (!portfolio?.sourceDraft) return null;

    setIsRegenerating(true);

    try {
      const generation = await generatePortfolioContent(portfolio.sourceDraft);
      const regeneratedAt = new Date().toISOString();
      const updates = {
        portfolioData: generation.portfolioData,
        generatedContent: generation.generatedContent,
        model: generation.model,
        regeneratedAt,
      };

      await updateGeneratedPortfolio(portfolio.id, updates);
      notify('Portfolio Regenerated');

      return {
        ...portfolio,
        ...updates,
        updatedAt: regeneratedAt,
      };
    } catch (error) {
      notify('Portfolio generation failed.', 'error');
      throw error;
    } finally {
      setIsRegenerating(false);
    }
  };

  return { isRegenerating, regeneratePortfolio };
}
