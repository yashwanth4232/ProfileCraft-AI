import { deleteGeneratedPortfolio } from './generatedPortfolios';
import { deletePortfolioDraft } from './portfolioDrafts';
import { deletePortfolioExportsByPortfolio } from './portfolioExports';

export async function deletePortfolioBundle(portfolioId, sourceDraftId) {
  await deletePortfolioExportsByPortfolio(portfolioId);
  await deleteGeneratedPortfolio(portfolioId);
  await deletePortfolioDraft(sourceDraftId);
}
