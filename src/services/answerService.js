import OpenAI from 'openai';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * @param {string} question
 * @param {Array<{text: string, start_ts: number, end_ts: number}>} chunks
 * @returns {Promise<string>}
 */
export async function generateAnswer(question, chunks) {
  const context = chunks
    .map((c, i) => `[${i + 1}] (${c.start_ts}s - ${c.end_ts}s): ${c.text}`)
    .join('\n\n');

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content:
        'You are a helpful assistant that answers questions based on the provided video transcript excerpts. ' +
          'You answer questions using ONLY the provided video transcript excerpts. ' +
          'If the excerpts do not contain enough information to answer, say so clearly. ' +
          'Do not use outside knowledge.',
      },
      {
        role: 'user',
        content: `Question: ${question}\n\nTranscript excerpts:\n${context}`,
      },
    ],
  });

  return response.choices[0].message.content;
}