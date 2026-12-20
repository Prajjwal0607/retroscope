import type { UploadedFile } from '../../types';

interface FileListProps {
  files: UploadedFile[];
  onAuthorChange: (index: number, author: string) => void;
  onRemove: (index: number) => void;
}

/** List of uploaded files with an author input and remove button per file. */
export function FileList({ files, onAuthorChange, onRemove }: FileListProps) {
  if (files.length === 0) return null;

  return (
    <ul className="divide-y divide-slate-200 card">
      {files.map((file, index) => {
        const inputId = `file-author-${index}`;
        return (
          <li
            key={`${file.name}-${index}`}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
          >
            <div>
              <p className="text-sm font-medium text-slate-900">{file.name}</p>
              <p className="text-xs text-slate-600">Kind: {file.kind}</p>
            </div>
            <div className="flex items-center gap-3">
              <label htmlFor={inputId} className="text-xs font-medium text-slate-700">
                Author
                <input
                  id={inputId}
                  type="text"
                  value={file.author}
                  onChange={(event) => onAuthorChange(index, event.target.value)}
                  className="ml-2 w-28 input !py-1"
                />
              </label>
              <button
                type="button"
                onClick={() => onRemove(index)}
                aria-label={`Remove ${file.name}`}
                className="btn-secondary btn-sm"
              >
                Remove
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
