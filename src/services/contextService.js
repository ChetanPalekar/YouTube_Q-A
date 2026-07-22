import OpenAI from 'openai';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * Rewrites a possibly-ambiguous follow-up question into a standalone question,
 * using the running conversation summary as context.
 *
 * @param {string} question
 * @param {string|null} sessionSummary
 * @returns {Promise<string>}
 */
export async function contextualizeQuestion(question, sessionSummary) {
  if (!sessionSummary) {
    // First message in a session — nothing to contextualize against
    return question;
  }

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content:
          'Given a summary of a conversation so far and a new question, rewrite the question ' +
          'to be fully standalone and self-contained, resolving any pronouns or references ' +
          '(e.g. "it", "that", "after that") using the conversation context. ' +
          'If the question is already standalone, return it unchanged. ' +
          'Return ONLY the rewritten question, nothing else.',
      },
      {
        role: 'user',
        content: `Conversation summary so far: ${sessionSummary}\n\nNew question: ${question}`,
      },
    ],
  });

  return response.choices[0].message.content.trim();
}