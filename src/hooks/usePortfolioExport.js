import { useState } from 'react';
import { downloadBlob, exportPortfolioSource } from '../services/exportApi';
import { incrementGeneratedPortfolioMetric } from '../services/generatedPortfolios';
import {
  incrementPortfolioExport,
  listPortfolioExportsByPortfolio,
  savePortfolioExport,
} from '../services/portfolioExports';
import useNotifications from './useNotifications';

export default function usePortfolioExport(user) {
  const { notify } = useNotifications();
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState('idle');
  const [exportError, setExportError] = useState('');
  const [exportRecord, setExportRecord] = useState(null);

  const exportPortfolio = async (portfolio) => {
    if (!portfolio) return null;

    setIsExporting(true);
    setExportStatus('exporting');
    setExportError('');

    try {
      const blob = await exportPortfolioSource(portfolio.id, portfolio);
      downloadBlob(blob, 'portfolio.zip');

      const existingRecord = exportRecord || (await listPortfolioExportsByPortfolio(portfolio.id))[0];

      if (existingRecord?.id) {
        const nextDownloadCount = (existingRecord.downloadCount || 0) + 1;
        await incrementPortfolioExport(existingRecord.id, nextDownloadCount);
        setExportRecord({
          ...existingRecord,
          downloadCount: nextDownloadCount,
        });
      } else {
        const record = {
          userId: user.uid,
          portfolioId: portfolio.id,
          theme: portfolio.theme,
        };
        const exportId = await savePortfolioExport(record);
        setExportRecord({
          id: exportId,
          ...record,
          downloadCount: 1,
        });
      }

      await incrementGeneratedPortfolioMetric(portfolio.id, 'downloadCount');
      setExportStatus('success');
      notify('Download Complete');
      return true;
    } catch (exportFailure) {
      setExportStatus('error');
      setExportError(exportFailure.message || 'Unable to generate source code package.');
      notify('Unable to generate source code package.', 'error');
      return false;
    } finally {
      setIsExporting(false);
    }
  };

  return {
    isExporting,
    exportStatus,
    exportError,
    exportRecord,
    exportPortfolio,
  };
}
