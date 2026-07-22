import { classifyIntent } from '../services/intentService.js';
import { searchChunks } from '../services/searchService.js';
import { generateAnswer } from '../services/answerService.js';
import { searchWeb } from '../services/webSearchService.js';
import { getPersonaResponse } from '../services/personaService.js';
import { isQuestionInScope } from '../services/scopeService.js';
import { contextualizeQuestion } from '../services/contextService.js';
import { pool } from '../db/pool.js';

export async function classifyIntentNode(state) {
    const intent = await classifyIntent(state.searchQuestion);
    console.log("intent", intent);
    return { intent };
}

export async function agentMetaNode(state) {
    return {
        answer: getPersonaResponse(),
        source: 'agent',
    };
}

export async function searchChunksNode(state) {
    const matches = await searchChunks(state.searchQuestion, state.videoId ?? null);

    if (matches.length === 0) {
        return { matches: [] };
    }

    const pointIds = matches.map((m) => m.id);
    const { rows } = await pool.query(
        `SELECT c.qdrant_point_id, c.video_id, c.start_ts, c.end_ts, c.text, v.title AS video_title
       FROM chunks c
       JOIN videos v ON v.id = c.video_id
       WHERE c.qdrant_point_id = ANY($1::uuid[])`,
        [pointIds]
    );

    return { matches, chunks: rows };
}

export async function generateVideoAnswerNode(state) {
    const answer = await generateAnswer(state.searchQuestion, state.chunks);
    return {
        answer,
        source: 'video',
    };
}

export async function webSearchNode(state) {
    const result = await searchWeb(state.questsearchQuestionion);
    return {
        answer: result.answer,
        source: 'web',
        sources: result.sources,
    };
}

export async function scopeCheckNode(state) {
    const inScope = await isQuestionInScope(state.searchQuestion);
    return { inScope };
}

export function outOfScopeNode(state) {
    return {
        answer:
            "That question doesn't seem related to any of your uploaded videos, so I can't help with it here. " +
            "Try asking something about the content you've uploaded.",
        source: 'out_of_scope',
    };
}

export async function contextualizeNode(state) {
    const standaloneQuestion = await contextualizeQuestion(state.question, state.sessionSummary);
    return { searchQuestion: standaloneQuestion };
}