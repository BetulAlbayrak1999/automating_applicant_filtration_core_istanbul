import type { ScoreResult } from '@aaf/shared';
import {
  buildScoringPrompt,
  parseScoreJson,
  PROMPT_VERSION,
  type CourseCriteria,
  type RedactedApplicant,
  type ScoreProvider,
} from './types';

const MODEL = 'gpt-4o-mini';

export class OpenAIProvider implements ScoreProvider {
  readonly name = 'openai';
  constructor(private readonly apiKey: string) {}

  async score(input: RedactedApplicant, criteria: CourseCriteria): Promise<ScoreResult> {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: buildScoringPrompt(input, criteria) }],
      }),
    });

    if (!res.ok) throw new Error(`OpenAI API error ${res.status}: ${await res.text()}`);
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const text = data.choices?.[0]?.message?.content ?? '';
    const { score, explanation } = parseScoreJson(text);
    return { score, explanation, model: `${MODEL}#${PROMPT_VERSION}` };
  }
}
