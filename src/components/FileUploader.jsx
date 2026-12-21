import { useRef, useState } from 'react';
import { Upload, FileText, X } from 'lucide-react';

const ACCEPT = '.csv,.xlsx,.xls,.txt,.pdf,.png,.jpg,.jpeg,.webp';

export default function FileUploader({ onFile, accept = ACCEPT, label = 'Upload file' }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [selected, setSelected] = useState(null);

  const handleFile = (file) => {
    if (!file) return;
    setSelected({ name: file.name, size: file.size });
    onFile(file);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const clear = () => {
    setSelected(null);
    if (inputRef.current) inputRef.current.value = '';
    onFile(null);
  };

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`relative rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
          dragOver ? 'border-teal-500 bg-teal-50/50' : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={(e) => handleFile(e.target.files?.[0] || null)}
          aria-label={label}
        />
        <div className="pointer-events-none">
          <div className="mx-auto w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-500 mb-3">
            <Upload size={22} />
          </div>
          <p className="text-sm font-medium text-slate-800">
            <span className="text-teal-700">Click to upload</span> or drag and drop
          </p>
          <p className="text-xs text-slate-500 mt-1">CSV, Excel, TXT, PDF, or screenshot image (PNG/JPG/WEBP)</p>
        </div>
      </div>
      {selected && (
        <div className="mt-3 flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-white border border-line">
          <div className="flex items-center gap-2 min-w-0">
            <FileText size={16} className="text-teal-700 flex-shrink-0" />
            <span className="text-sm text-slate-800 truncate">{selected.name}</span>
            <span className="text-xs text-slate-500 flex-shrink-0">({(selected.size / 1024).toFixed(1)} KB)</span>
          </div>
          <button onClick={clear} className="p-1 text-slate-400 hover:text-slate-700" aria-label="Remove file">
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
