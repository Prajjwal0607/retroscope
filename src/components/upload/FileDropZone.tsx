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
      className={`rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
        dragging ? 'border-slate-900 bg-slate-100' : 'border-slate-300 bg-white'
      }`}
    >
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
        className="mt-3 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-50"
      >
        Choose files or drop here
      </button>
    </div>
  );
}
