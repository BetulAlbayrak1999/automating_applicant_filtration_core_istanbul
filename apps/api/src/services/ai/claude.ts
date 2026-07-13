import type { ScoreResult } from '@aaf/shared';
import {
  buildScoringPrompt,
  parseScoreJson,
  PROMPT_VERSION,
  type CourseCriteria,
  type RedactedApplicant,
  type ScoreProvider,
} from './types';

const MODEL = 'claude-3-5-sonnet-latest';

export class ClaudeProvider implements ScoreProvider {
  readonly name = 'claude';
  constructor(private readonly apiKey: string) {}

  async score(input: RedactedApplicant, criteria: CourseCriteria): Promise<ScoreResult> {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 500,
        messages: [{ role: 'user', content: buildScoringPrompt(input, criteria) }],
      }),
    });

    if (!res.ok) throw new Error(`Claude API error ${res.status}: ${await res.text()}`);
    const data = (await res.json()) as { content?: Array<{ text?: string }> };
    const text = data.content?.map((c) => c.text ?? '').join('') ?? '';
    const { score, explanation } = parseScoreJson(text);
    return { score, explanation, model: `${MODEL}#${PROMPT_VERSION}` };
  }
}
