import { v4 as uuidv4 } from 'uuid';
import { embedTexts } from './embeddingService.js';
import { qdrantClient, COLLECTION_NAME } from './qdrantService.js';
import { pool } from '../db/pool.js';
import { generateVideoSummary } from './summaryService.js';

/**
 * @param {string} title - video title (for now, just filename)
 * @param {Array<{start:number, end:number, text:string}>} chunks
 * @returns {Promise<{videoId: number, chunkCount: number}>}
 */
export async function ingestChunks(title, chunks, userId) {
    // 1. Generate embeddings for all chunk texts in one batch call
    const texts = chunks.map((c) => c.text);
    const vectors = await embedTexts(texts);
  
    // 2. Generate a short topic summary for scope-checking later
    const summary = await generateVideoSummary(chunks);
  
    // 3. Create the video row now that we have the summary
    const videoResult = await pool.query(
        'INSERT INTO videos (title, summary, user_id) VALUES ($1, $2, $3) RETURNING id',
        [title, summary, userId]
      );
    const videoId = videoResult.rows[0].id;

  // 3. Generate a matching UUID for each chunk — used as the shared key
  //    between Qdrant (point id) and Postgres (qdrant_point_id column)
  const pointIds = chunks.map(() => uuidv4());

  // 4. Build Qdrant points
  const points = chunks.map((chunk, i) => ({
    id: pointIds[i],
    vector: vectors[i],
    payload: {
      video_id: videoId,
      user_id: userId,
      start_ts: chunk.start,
      end_ts: chunk.end,
    },
  }));

  // 5. Upsert all points into Qdrant in one call
  await qdrantClient.upsert(COLLECTION_NAME, { points });

  // 6. Insert matching rows into Postgres chunks table
  for (let i = 0; i < chunks.length; i++) {
    await pool.query(
      `INSERT INTO chunks (video_id, qdrant_point_id, start_ts, end_ts, text)
       VALUES ($1, $2, $3, $4, $5)`,
      [videoId, pointIds[i], chunks[i].start, chunks[i].end, chunks[i].text]
    );
  }

  return { videoId, chunkCount: chunks.length };
}