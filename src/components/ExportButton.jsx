import { Download } from 'lucide-react';
import Button from './Button';

export default function ExportButton({ onExport, isExporting }) {
  return (
    <Button
      variant="export"
      className="inline-flex items-center justify-center text-white no-underline"
      onClick={onExport}
      disabled={isExporting}
    >
      <Download className="h-4 w-4" aria-hidden="true" />
      {isExporting ? 'Preparing Package...' : 'Download Source Code'}
    </Button>
  );
}
