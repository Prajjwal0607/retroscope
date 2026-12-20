import { useId, useRef, useState } from 'react';

interface FileDropZoneProps {
  onFilesSelected: (files: FileList) => void;
  disabled?: boolean;
}

/** Keyboard-accessible file drop zone backed by a button and labelled file input. */
export function FileDropZone({ onFilesSelected, disabled = false }: FileDropZoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (!disabled && event.dataTransfer.files.length > 0) {
      onFilesSelected(event.dataTransfer.files);
    }
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
        dragging ? 'border-brand-500 bg-brand-50' : 'border-slate-300 bg-white/70 hover:border-slate-400'
      }`}
    >
      <div aria-hidden="true" className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-700">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <label htmlFor={inputId} className="block text-sm font-medium text-slate-900">
        Upload journals, calendars (.ics), or CSVs (.md, .txt, .ics, .csv)
      </label>
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        multiple
        accept=".md,.txt,.ics,.csv"
        disabled={disabled}
        onChange={(event) => {
          if (event.target.files && event.target.files.length > 0) {
            onFilesSelected(event.target.files);
            event.target.value = '';
          }
        }}
        className="sr-only"
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="btn-primary mt-4"
      >
        Choose files or drop here
      </button>
    </div>
  );
}
