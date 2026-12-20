import { PROFILE_OPTIONS } from '../../config';
import type { ProfileId } from '../../types';

interface ProfilePickerProps {
  profile: ProfileId;
  onChange: (profile: ProfileId) => void;
}

const PROFILE_ICONS: Record<ProfileId, string> = {
  personal: '🌿',
  work: '💼',
  team: '👥',
  money: '💳',
};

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
              className={`flex cursor-pointer flex-col rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 ${
                checked
                  ? 'border-brand-500 bg-brand-50/70 text-slate-900 ring-1 ring-brand-500 shadow-card'
                  : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:shadow-card'
              }`}
            >
              <div className="flex items-center gap-2">
                <input
                  type="radio"
                  name="retroscope-profile"
                  value={option.id}
                  checked={checked}
                  onChange={() => onChange(option.id)}
                  className="h-4 w-4 accent-brand-600"
                />
                <span aria-hidden="true" className="text-base">{PROFILE_ICONS[option.id]}</span>
                <span className="font-medium">{option.label}</span>
              </div>
              <span className={`mt-1 text-xs ${'text-slate-600'}`}>
                {option.description}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
