import { z } from 'zod';
import { GEMINI_SCHEMAS } from './geminiSchemas.js';

export { GEMINI_SCHEMAS };

export const SCHEMA_NAMES = ['findings', 'challenge', 'plan', 'story', 'audit', 'claims'] as const;
export type SchemaName = (typeof SCHEMA_NAMES)[number];

export const findingSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  type: z.enum(['pattern', 'turning_point', 'blind_spot', 'broken_promise', 'disagreement']),
  evidenceIds: z.array(z.string()),
  authors: z.array(z.string()),
  confidence: z.enum(['high', 'medium', 'thin']),
  caveat: z.string(),
  months: z.array(z.string()),
});

export const findingsSchema = z.object({
  findings: z.array(findingSchema),
});

export const challengeSchema = z.object({
  verdict: z.enum(['revised', 'defended']),
  analystArgument: z.string(),
  skepticArgument: z.string(),
  revisedFinding: findingSchema,
  evidenceIds: z.array(z.string()),
  reason: z.string(),
});

export const planSchema = z.object({
  goalAudit: z.array(
    z.object({
      goal: z.string(),
      status: z.enum(['achieved', 'drifted', 'abandoned', 'no_evidence']),
      evidenceIds: z.array(z.string()),
      note: z.string(),
    }),
  ),
  goals: z.array(
    z.object({
      title: z.string(),
      why: z.string(),
      findingIds: z.array(z.string()),
      quarter: z.enum(['Q1', 'Q2', 'Q3', 'Q4']),
      firstStep: z.string(),
      sizeNote: z.string(),
    }),
  ),
  earlyWarnings: z.array(
    z.object({
      signal: z.string(),
      evidenceIds: z.array(z.string()),
    }),
  ),
  premortem: z.array(
    z.object({
      risk: z.string(),
      evidenceIds: z.array(z.string()),
      prevention: z.string(),
    }),
  ),
});

export const storySchema = z.object({
  title: z.string(),
  markdown: z.string(),
});

export const auditSchema = z.object({
  leaks: z.array(
    z.object({
      sentence: z.string(),
      privateItemId: z.string(),
    }),
  ),
  passed: z.boolean(),
});

export const claimsSchema = z.object({
  claims: z.array(
    z.object({
      claim: z.string(),
      status: z.enum(['supported', 'weak', 'no_evidence']),
      evidenceIds: z.array(z.string()),
      note: z.string(),
    }),
  ),
});

export const ZOD_SCHEMAS = {
  findings: findingsSchema,
  challenge: challengeSchema,
  plan: planSchema,
  story: storySchema,
  audit: auditSchema,
  claims: claimsSchema,
} as const;

export type SchemaOutputMap = {
  findings: z.infer<typeof findingsSchema>;
  challenge: z.infer<typeof challengeSchema>;
  plan: z.infer<typeof planSchema>;
  story: z.infer<typeof storySchema>;
  audit: z.infer<typeof auditSchema>;
  claims: z.infer<typeof claimsSchema>;
};

export type ValidatedFinding = z.infer<typeof findingSchema>;
