import OpenAI from 'openai';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * @param {Array<{text: string}>} chunks - all chunks for a video
 * @returns {Promise<string>} short topic summary
 */
export async function generateVideoSummary(chunks) {
  // Cap input size — we don't need the whole transcript, just enough to identify topic
  const sampleText = chunks.map((c) => c.text).join(' ').slice(0, 6000);

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content:
          'Summarize what this video transcript is about in 1-2 sentences. ' +
          'Focus on the topic/subject matter, not specific details. This will be used ' +
          'to judge whether future questions are relevant to this video.',
      },
      { role: 'user', content: sampleText },
    ],
  });

  return response.choices[0].message.content.trim();
}