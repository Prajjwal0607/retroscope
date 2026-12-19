import { PROFILE_OPTIONS } from '../../config';
import type { ProfileId } from '../../types';

interface ProfilePickerProps {
  profile: ProfileId;
  onChange: (profile: ProfileId) => void;
}

/** Radio group for selecting one of the four RetroScope profiles. */
export function ProfilePicker({ profile, onChange }: ProfilePickerProps) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold text-slate-900">1. Choose a profile</legend>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {PROFILE_OPTIONS.map((option) => {
          const checked = profile === option.id;
          return (
            <label
              key={option.id}
              className={`flex cursor-pointer flex-col rounded-lg border p-3 transition-colors ${
                checked
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-300 bg-white text-slate-900 hover:border-slate-500'
              }`}
            >
              <div className="flex items-center gap-2">
                <input
                  type="radio"
                  name="retroscope-profile"
                  value={option.id}
                  checked={checked}
                  onChange={() => onChange(option.id)}
                  className="h-4 w-4 accent-slate-900"
                />
                <span className="font-medium">{option.label}</span>
              </div>
              <span className={`mt-1 text-xs ${checked ? 'text-slate-200' : 'text-slate-600'}`}>
                {option.description}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
