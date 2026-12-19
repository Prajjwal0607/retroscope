import { useId } from 'react';
import type { UserSettings } from '../../types';

interface SettingsScreenProps {
  settings: UserSettings;
  onChange: (settings: UserSettings) => void;
}

const MODEL_OPTIONS = [
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
  'gemini-pro-latest',
  'gemini-3.8-flash',
  'gemini-3.7-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-pro',
] as const;

/** Settings screen for optional user-provided Gemini API key and model stored in IndexedDB. */
export function SettingsScreen({ settings, onChange }: SettingsScreenProps) {
  const keyId = useId();
  const modelId = useId();

  return (
    <section aria-labelledby="settings-heading" className="max-w-xl space-y-5">
      <div>
        <h2 id="settings-heading" tabIndex={-1} className="text-xl font-semibold text-slate-900">
          Settings
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          By default RetroScope uses the free-tier model configuration (and Demo mode if no server
          key is set). Optionally add your own Gemini API key and preferred model here—stored only
          in your browser&apos;s IndexedDB.
        </p>
      </div>

      <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
        <div>
          <label htmlFor={keyId} className="block text-sm font-medium text-slate-900">
            Gemini API Key (optional)
          </label>
          <input
            id={keyId}
            type="password"
            value={settings.apiKey}
            placeholder="Enter Gemini API key"
            onChange={(event) => onChange({ ...settings, apiKey: event.target.value })}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
          />
        </div>

        <div>
          <label htmlFor={modelId} className="block text-sm font-medium text-slate-900">
            Preferred Model
          </label>
          <select
            id={modelId}
            value={settings.model}
            onChange={(event) => onChange({ ...settings, model: event.target.value })}
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
          >
            <option value="">Default (gemini-2.5-flash)</option>
            {MODEL_OPTIONS.map((model) => (
              <option key={model} value={model}>
                {model}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => onChange({ apiKey: '', model: '' })}
          className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          Reset to default
        </button>
      </div>
    </section>
  );
}
