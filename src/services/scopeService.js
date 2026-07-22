import OpenAI from 'openai';
import { z } from 'zod';
import { zodResponseFormat } from 'openai/helpers/zod';
import { pool } from '../db/pool.js';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const ScopeSchema = z.object({
  inScope: z.boolean(),
});

/**
 * @param {string} question
 * @returns {Promise<boolean>}
 */
export async function isQuestionInScope(question) {
  const { rows } = await pool.query(
    'SELECT title, summary FROM videos WHERE summary IS NOT NULL ORDER BY id DESC LIMIT 20',
    []
  );

  if (rows.length === 0) {
    // No videos uploaded yet — nothing to be "in scope" of
    return false;
  }

  const topicList = rows
    .map((r, i) => `${i + 1}. ${r.title}: ${r.summary}`)
    .join('\n');

  const response = await client.chat.completions.parse({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content:
          'You are given a list of video topics the user has uploaded, and a question. ' +
          'Decide if the question is plausibly related to ANY of these topics — even loosely. ' +
          'Be reasonably generous: related follow-ups, clarifications, or adjacent topics count as in-scope. ' +
          'Only mark false if the question is clearly unrelated to all listed topics.',
      },
      {
        role: 'user',
        content: `Video topics:\n${topicList}\n\nQuestion: ${question}`,
      },
    ],
    response_format: zodResponseFormat(ScopeSchema, 'scope'),
  });

  return response.choices[0].message.parsed.inScope;
}