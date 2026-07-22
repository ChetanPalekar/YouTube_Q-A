import OpenAI from 'openai';
import { pool } from '../db/pool.js';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function updateSessionSummary(sessionId, existingSummary, question, answer) {
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content:
          'Maintain a running summary of a conversation. Given the existing summary (may be empty) ' +
          'and the latest question/answer exchange, produce an updated summary. ' +
          'Keep it concise (3-5 sentences max) — capture key topics discussed and important facts, ' +
          'not verbatim text.',
      },
      {
        role: 'user',
        content:
          `Existing summary: ${existingSummary || '(none yet, this is the first exchange)'}\n\n` +
          `New question: ${question}\nNew answer: ${answer}`,
      },
    ],
  });

  const newSummary = response.choices[0].message.content.trim();

  await pool.query('UPDATE chat_sessions SET summary = $1 WHERE id = $2', [newSummary, sessionId]);

  return newSummary;
}