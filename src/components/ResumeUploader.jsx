import { useRef, useState } from 'react';
import { FileText, UploadCloud } from 'lucide-react';
import Button from './Button';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const ACCEPTED_EXTENSIONS = ['.pdf', '.docx'];

function isAcceptedFile(file) {
  const fileName = file.name.toLowerCase();
  return ACCEPTED_TYPES.includes(file.type) || ACCEPTED_EXTENSIONS.some((ext) => fileName.endsWith(ext));
}

export default function ResumeUploader({ file, onFileSelect, disabled }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');

  const validateAndSelect = (selectedFile) => {
    setError('');

    if (!selectedFile) return;

    if (!isAcceptedFile(selectedFile)) {
      setError('Please upload a PDF or DOCX resume.');
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError('Resume file size must be 10 MB or less.');
      return;
    }

    onFileSelect(selectedFile);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    validateAndSelect(event.dataTransfer.files?.[0]);
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <div
        className={`flex min-h-72 flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center transition ${
          isDragging ? 'border-emerald-400 bg-emerald-50' : 'border-slate-300 bg-slate-50'
        }`}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <span className="grid h-16 w-16 place-items-center rounded-lg bg-emerald-100 text-emerald-700">
          <UploadCloud className="h-8 w-8" aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-xl font-bold text-slate-950">Drag and drop your resume</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
          Accepted formats are PDF and DOCX. Maximum file size is 10 MB.
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={(event) => validateAndSelect(event.target.files?.[0])}
          disabled={disabled}
        />
        <Button className="mt-6" onClick={() => inputRef.current?.click()} disabled={disabled}>
          Browse File
        </Button>
      </div>

      {file ? (
        <div className="mt-5 flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
          <FileText className="h-5 w-5 text-emerald-700" aria-hidden="true" />
          <span className="min-w-0 truncate text-sm font-semibold">{file.name}</span>
        </div>
      ) : null}

      {error ? <p className="mt-3 text-sm font-medium text-red-600">{error}</p> : null}
    </section>
  );
}
