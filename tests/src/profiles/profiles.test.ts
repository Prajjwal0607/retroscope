import { describe, expect, it } from 'vitest';
import { PROFILES } from '../../../src/profiles';
import type { ProfileId } from '../../../src/types';

describe('profiles', () => {
  const ids: ProfileId[] = ['personal', 'work', 'team', 'money'];

  it('ensures every profile has required fields, audiences, and sample questions', () => {
    for (const id of ids) {
      const profile = PROFILES[id];
      expect(profile.id).toBe(id);
      expect(profile.label.length).toBeGreaterThan(0);
      expect(profile.description.length).toBeGreaterThan(0);
      expect(profile.findingsFocus.length).toBeGreaterThan(0);
      expect(profile.storyAudiences.length).toBeGreaterThanOrEqual(2);
      expect(profile.sampleQuestions.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('includes manager self-review for work and hides amounts in money public story', () => {
    expect(PROFILES.work.storyAudiences.some((a) => a.label === 'Self-review for my manager')).toBe(
      true,
    );
    const moneyPublic = PROFILES.money.storyAudiences.find((a) => a.label.includes('Public'));
    expect(moneyPublic?.instructions.toLowerCase()).toContain('hide exact currency amounts');
  });
});
