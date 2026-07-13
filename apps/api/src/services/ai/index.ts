import type { AiProvider } from '@aaf/shared';
import type { Bindings } from '../../env';
import { ClaudeProvider } from './claude';
import { OpenAIProvider } from './openai';
import type { ScoreProvider } from './types';

export * from './types';

/** Resolve the AI provider to use, honoring an optional per-course override. */
export function getScoreProvider(env: Bindings, override?: AiProvider | null): ScoreProvider {
  const selected = (override ?? env.AI_PROVIDER) as AiProvider;
  switch (selected) {
    case 'openai': {
      if (!env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is not configured');
      return new OpenAIProvider(env.OPENAI_API_KEY);
    }
    case 'claude':
    default: {
      if (!env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY is not configured');
      return new ClaudeProvider(env.ANTHROPIC_API_KEY);
    }
  }
}
