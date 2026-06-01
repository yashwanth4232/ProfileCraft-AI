import { FileUp } from 'lucide-react';

function fileSummary(file) {
  return {
    name: file.name,
    size: file.size,
    type: file.type,
    lastModified: file.lastModified,
  };
}

export default function AssetUploader({ label, description, accept, multiple = false, files, onChange }) {
  const handleChange = (event) => {
    const selectedFiles = Array.from(event.target.files || []).map(fileSummary);
    onChange(multiple ? [...files, ...selectedFiles] : selectedFiles.slice(0, 1));
    event.target.value = '';
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-white text-emerald-700">
          <FileUp className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-slate-950">{label}</h3>
          <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
          <label className="mt-4 inline-flex min-h-10 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
            Browse Files
            <input type="file" className="hidden" accept={accept} multiple={multiple} onChange={handleChange} />
          </label>
        </div>
      </div>

      {files.length ? (
        <ul className="mt-4 space-y-2">
          {files.map((file) => (
            <li key={`${label}-${file.name}-${file.lastModified}`} className="truncate text-sm text-slate-700">
              {file.name}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
