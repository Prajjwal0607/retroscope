export type ProfileId = 'personal' | 'work' | 'team' | 'money';

export type EvidenceKind = 'journal' | 'calendar' | 'csv' | 'retro' | 'note';

export interface EvidenceItem {
  id: string;
  source: string;
  author: string;
  date: string | null;
  kind: EvidenceKind;
  text: string;
  isPrivate: boolean;
  isRollup?: boolean;
  coversIds?: string[];
}

export interface UploadedFile {
  name: string;
  author: string;
  kind: EvidenceKind;
}

export interface MonthMetrics {
  month: string;
  author: string;
  entries: number;
  events: number;
  meetingHours: number;
  lateEvents: number;
  spend: number;
  income: number;
  incidents: number;
  negativeWords: number;
}

export interface PromiseItem {
  id: string;
  evidenceId: string;
  author: string;
  date: string | null;
  text: string;
  status: 'kept' | 'broken' | 'silent';
  laterEvidenceIds: string[];
}

export type { PromiseItem as Promise };

export type ConfidenceLevel = 'high' | 'medium' | 'thin';

export type FindingType =
  | 'pattern'
  | 'turning_point'
  | 'blind_spot'
  | 'broken_promise'
  | 'disagreement';

export type FindingVote = 'agree' | 'disagree';

export interface FindingHistoryEntry {
  version: number;
  finding: {
    title: string;
    summary: string;
    type: FindingType;
    evidenceIds: string[];
    authors: string[];
    confidence: ConfidenceLevel;
    caveat: string;
    months: string[];
  };
  verdict: 'revised' | 'defended';
  reason: string;
  userReason: string;
  at: string;
}

export interface Finding {
  id: string;
  title: string;
  summary: string;
  type: FindingType;
  evidenceIds: string[];
  authors: string[];
  confidence: ConfidenceLevel;
  caveat: string;
  months: string[];
  isPrivate: boolean;
  history?: FindingHistoryEntry[];
  votes?: Record<string, FindingVote>;
}

export interface StoryAudience {
  id: string;
  label: string;
  instructions: string;
}

export interface ProfileConfig {
  id: ProfileId;
  label: string;
  description: string;
  findingsFocus: string;
  storyAudiences: StoryAudience[];
  sampleQuestions: string[];
}

export interface SampleManifestFile {
  name: string;
  author: string;
  kind: EvidenceKind;
  role?: 'goals' | 'claims';
}

export interface SampleManifest {
  profile: ProfileId;
  year: number;
  files: SampleManifestFile[];
}

export interface ParseResult {
  items: EvidenceItem[];
  warnings: string[];
}

export interface UserSettings {
  apiKey: string;
  model: string;
}
