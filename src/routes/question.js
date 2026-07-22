import express from 'express';
// import { searchChunks } from '../services/searchService.js';
// import { pool } from '../db/pool.js';
// import { generateAnswer } from '../services/answerService.js';
// import { searchWeb } from '../services/webSearchService.js';
// import { classifyIntent } from '../services/intentService.js';
// import { getPersonaResponse } from '../services/personaService.js';
import { compiledGraph } from '../graph/graph.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { addMessage, maybeSetTitle } from '../services/chatService.js';
import { pool } from '../db/pool.js';
import { updateSessionSummary } from '../services/sessionSummaryService.js';

const router = express.Router();

router.get('/ask', requireAuth, async (req, res) => {
    try {
        const { question, videoId, sessionId } = req.query;
        console.log("question>>>>>", question);
        if (!question) {
            return res.status(400).json({ error: 'Query param "question" is required.' });
        }
        if (!sessionId) {
            return res.status(400).json({ error: 'Query param "sessionId" is required.' });
        }

        // Log the user's question first
        await addMessage(Number(sessionId), 'user', question);
        await maybeSetTitle(Number(sessionId), question);

        const sessionResult = await pool.query('SELECT summary FROM chat_sessions WHERE id = $1', [Number(sessionId)]);
        const sessionSummary = sessionResult.rows[0]?.summary ?? null;

        const result = await compiledGraph.invoke({
            question,
            sessionSummary,
            videoId: videoId ? Number(videoId) : null,
        });

        await updateSessionSummary(Number(sessionId), sessionSummary, question, result.answer);
        const timestamps = result.chunks?.map((c) => ({
            video_id: c.video_id,
            video_title: c.video_title,
            start_ts: c.start_ts,
            end_ts: c.end_ts,
          }));

        // Log the assistant's answer
        await addMessage(
            Number(sessionId),
            'assistant',
            result.answer,
            result.source,
            timestamps
        );

        return res.status(200).json({
            question,
            source: result.source,
            answer: result.answer,
            timestamps,
            sources: result.sources,
            note:
                result.source === 'web'
                    ? 'This answer is not from your uploaded videos — it is from a web search.'
                    : undefined,
        });
    } catch (err) {
        console.error('Question error:', err);
        res.status(500).json({ error: 'Failed to process question.' });
    }
});

// router.get('/ask', async (req, res) => {
//   try {
//     const { question, videoId } = req.query;

//     if (!question) {
//       return res.status(400).json({ error: 'Query param "question" is required.' });
//     }
//     const intent = await classifyIntent(question);

//     if (intent === 'agent_meta') {
//       return res.status(200).json({
//         question,
//         source: 'agent',
//         answer: getPersonaResponse(),
//       });
//     }

//     const matches = await searchChunks(question, videoId ? Number(videoId) : null);

//     if (matches.length === 0) {
//         const webResult = await searchWeb(question);

//         return res.status(200).json({
//           question,
//           source: 'web',
//           answer: webResult.answer,
//           note: 'This answer is not from your uploaded videos — it is from a web search.',
//           sources: webResult.sources,
//         });
//       }

//     // Look up full text for matched chunk ids from Postgres
//     const pointIds = matches.map((m) => m.id);
//     const { rows } = await pool.query(
//       `SELECT qdrant_point_id, video_id, start_ts, end_ts, text
//        FROM chunks WHERE qdrant_point_id = ANY($1::uuid[])`,
//       [pointIds]
//     );

//     const answer = await generateAnswer(question, rows);

//     return res.status(200).json({
//       question,
//       source: 'video',
//       answer,
//       timestamps: rows.map((r) => ({ start_ts: r.start_ts, end_ts: r.end_ts })),
//     });
//   } catch (err) {
//     console.error('Question error:', err);
//     res.status(500).json({ error: 'Failed to process question.' });
//   }
// });

export default router;