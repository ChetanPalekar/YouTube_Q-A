import { tavily } from '@tavily/core';

const client = tavily({ apiKey: process.env.TAVILY_API_KEY });

/**
 * @param {string} question
 * @returns {Promise<{answer: string, sources: Array<{title: string, url: string}>}>}
 */
export async function searchWeb(question) {
  const result = await client.search(question, {
    search_depth: 'basic',
    include_answer: true,
    max_results: 3,
  });

  return {
    answer: result.answer,
    sources: result.results.map((r) => ({ title: r.title, url: r.url })),
  };
}