import { Type, type Schema } from '@google/genai';

const FINDING_GEMINI_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    title: { type: Type.STRING },
    summary: { type: Type.STRING },
    type: {
      type: Type.STRING,
      enum: ['pattern', 'turning_point', 'blind_spot', 'broken_promise', 'disagreement'],
    },
    evidenceIds: { type: Type.ARRAY, items: { type: Type.STRING } },
    authors: { type: Type.ARRAY, items: { type: Type.STRING } },
    confidence: { type: Type.STRING, enum: ['high', 'medium', 'thin'] },
    caveat: { type: Type.STRING },
    months: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ['id', 'title', 'summary', 'type', 'evidenceIds', 'authors', 'confidence', 'caveat', 'months'],
};

export const GEMINI_SCHEMAS = {
  findings: {
    type: Type.OBJECT,
    properties: { findings: { type: Type.ARRAY, items: FINDING_GEMINI_SCHEMA } },
    required: ['findings'],
  },
  challenge: {
    type: Type.OBJECT,
    properties: {
      verdict: { type: Type.STRING, enum: ['revised', 'defended'] },
      analystArgument: { type: Type.STRING },
      skepticArgument: { type: Type.STRING },
      revisedFinding: FINDING_GEMINI_SCHEMA,
      evidenceIds: { type: Type.ARRAY, items: { type: Type.STRING } },
      reason: { type: Type.STRING },
    },
    required: ['verdict', 'analystArgument', 'skepticArgument', 'revisedFinding', 'evidenceIds', 'reason'],
  },
  plan: {
    type: Type.OBJECT,
    properties: {
      goalAudit: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            goal: { type: Type.STRING },
            status: { type: Type.STRING, enum: ['achieved', 'drifted', 'abandoned', 'no_evidence'] },
            evidenceIds: { type: Type.ARRAY, items: { type: Type.STRING } },
            note: { type: Type.STRING },
          },
          required: ['goal', 'status', 'evidenceIds', 'note'],
        },
      },
      goals: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            why: { type: Type.STRING },
            findingIds: { type: Type.ARRAY, items: { type: Type.STRING } },
            quarter: { type: Type.STRING, enum: ['Q1', 'Q2', 'Q3', 'Q4'] },
            firstStep: { type: Type.STRING },
            sizeNote: { type: Type.STRING },
          },
          required: ['title', 'why', 'findingIds', 'quarter', 'firstStep', 'sizeNote'],
        },
      },
      earlyWarnings: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            signal: { type: Type.STRING },
            evidenceIds: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['signal', 'evidenceIds'],
        },
      },
      premortem: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            risk: { type: Type.STRING },
            evidenceIds: { type: Type.ARRAY, items: { type: Type.STRING } },
            prevention: { type: Type.STRING },
          },
          required: ['risk', 'evidenceIds', 'prevention'],
        },
      },
    },
    required: ['goalAudit', 'goals', 'earlyWarnings', 'premortem'],
  },
  story: {
    type: Type.OBJECT,
    properties: { title: { type: Type.STRING }, markdown: { type: Type.STRING } },
    required: ['title', 'markdown'],
  },
  audit: {
    type: Type.OBJECT,
    properties: {
      leaks: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: { sentence: { type: Type.STRING }, privateItemId: { type: Type.STRING } },
          required: ['sentence', 'privateItemId'],
        },
      },
      passed: { type: Type.BOOLEAN },
    },
    required: ['leaks', 'passed'],
  },
  claims: {
    type: Type.OBJECT,
    properties: {
      claims: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            claim: { type: Type.STRING },
            status: { type: Type.STRING, enum: ['supported', 'weak', 'no_evidence'] },
            evidenceIds: { type: Type.ARRAY, items: { type: Type.STRING } },
            note: { type: Type.STRING },
          },
          required: ['claim', 'status', 'evidenceIds', 'note'],
        },
      },
    },
    required: ['claims'],
  },
} satisfies Record<string, Schema>;
