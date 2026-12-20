/** Fired on window when the proxy answered with a different model than the one requested. */
export const MODEL_FALLBACK_EVENT = 'retroscope:model-fallback';

export interface ModelFallbackDetail {
  requestedModel: string;
  usedModel: string;
}
