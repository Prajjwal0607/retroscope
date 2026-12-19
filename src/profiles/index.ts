import type { ProfileConfig, ProfileId } from '../types';
import { moneyProfile } from './money';
import { personalProfile } from './personal';
import { teamProfile } from './team';
import { workProfile } from './work';

export const PROFILES: Record<ProfileId, ProfileConfig> = {
  personal: personalProfile,
  work: workProfile,
  team: teamProfile,
  money: moneyProfile,
};

/** Return the configuration object for a given ProfileId. */
export function getProfile(id: ProfileId): ProfileConfig {
  return PROFILES[id];
}
