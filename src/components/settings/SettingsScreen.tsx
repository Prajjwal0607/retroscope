import { useId } from 'react';
import { PageHeader } from '../ui/PageHeader';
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

  const usingOwnKey = settings.apiKey.trim().length > 0;

  return (
    <section aria-labelledby="settings-heading" className="space-y-6">
      <PageHeader
        id="settings-heading"
        eyebrow="Preferences"
        title="Settings"
        description="Choose how RetroScope talks to Gemini and see exactly what is stored on this device."
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card space-y-5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="section-title">AI model</h3>
              <p className="mt-1 text-sm text-slate-600">
                By default RetroScope uses the server&apos;s model configuration (and Demo mode if no server key is
                set). Optionally add your own Gemini API key and preferred model, stored only in your browser&apos;s
                IndexedDB.
              </p>
            </div>
            <span
              className={`chip ${usingOwnKey ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-slate-50 text-slate-700'}`}
            >
              <span aria-hidden="true">{usingOwnKey ? '●' : '○'}</span>
              {usingOwnKey ? 'Using your key' : 'Using server key'}
            </span>
          </div>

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
              className="input mt-1"
            />
            <p className="mt-1 text-xs text-slate-500">Sent only to RetroScope&apos;s own proxy for your requests. Never in the page bundle.</p>
          </div>

          <div>
            <label htmlFor={modelId} className="block text-sm font-medium text-slate-900">
              Preferred Model
            </label>
            <select
              id={modelId}
              value={settings.model}
              onChange={(event) => onChange({ ...settings, model: event.target.value })}
              className="input mt-1"
            >
              <option value="">Default (server setting)</option>
              {MODEL_OPTIONS.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500">If a model is unavailable, RetroScope falls back to a lighter one automatically.</p>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">Clears your key and model choice only. Your data is kept.</p>
            <button type="button" onClick={() => onChange({ apiKey: '', model: '' })} className="btn-secondary btn-sm shrink-0 whitespace-nowrap">
              Reset to default
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-6">
            <h3 className="section-title">Privacy &amp; data</h3>
            <ul className="mt-3 space-y-3 text-sm text-slate-700">
              {[
                ['Stored on this device', 'Files, evidence, findings, plans and stories live in IndexedDB.'],
                ['Sent for analysis', 'Only the evidence a request needs goes to Gemini via the proxy.'],
                ['Never shared', 'Items you mark private are removed before shareable stories.'],
              ].map(([title, text]) => (
                <li key={title} className="flex gap-3">
                  <span aria-hidden="true" className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-[10px] text-emerald-700">
                    ✓
                  </span>
                  <span>
                    <span className="block font-medium text-slate-900">{title}</span>
                    <span className="text-xs text-slate-600">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-6">
            <h3 className="section-title">How the AI is kept honest</h3>
            <ol className="mt-3 space-y-2 text-xs text-slate-600">
              <li><span className="font-semibold text-slate-900">Code computes.</span> Every number comes from tested functions, not the model.</li>
              <li><span className="font-semibold text-slate-900">Citations checked.</span> Unknown evidence IDs are removed; unsupported findings dropped.</li>
              <li><span className="font-semibold text-slate-900">Thin is flagged.</span> Fewer than 3 supporting items is always marked thin.</li>
            </ol>
          </div>

          <div className="card-muted p-5 text-xs text-slate-600">
            <p className="font-semibold text-slate-900">Keyboard</p>
            <p className="mt-1">
              Use <kbd className="rounded border border-slate-300 bg-white px-1">←</kbd>{' '}
              <kbd className="rounded border border-slate-300 bg-white px-1">→</kbd> to move between steps, and Tab to reach
              actions.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
