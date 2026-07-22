import { embedTexts } from './embeddingService.js';
import { qdrantClient, COLLECTION_NAME } from './qdrantService.js';

const SCORE_THRESHOLD = 0.35; // cosine similarity cutoff — we'll tune this later
const TOP_K = 5;

/**
 * @param {string} question
 * @param {number} [videoId] - optional filter to search within one video only
 * @returns {Promise<Array<{id: string, score: number, video_id: number, start_ts: number, end_ts: number}>>}
 */
export async function searchChunks(question, videoId = null) {
    const [queryVector] = await embedTexts([question]);
  
    const searchParams = {
      vector: queryVector,
      limit: TOP_K,
      with_payload: true,
    };
  
    if (videoId) {
      searchParams.filter = {
        must: [{ key: 'video_id', match: { value: videoId } }],
      };
    }
  
    const results = await qdrantClient.search(COLLECTION_NAME, searchParams);

  return results
    .filter((r) => r.score >= SCORE_THRESHOLD)
    .map((r) => ({
      id: r.id,
      score: r.score,
      video_id: r.payload.video_id,
      start_ts: r.payload.start_ts,
      end_ts: r.payload.end_ts,
    }));
}