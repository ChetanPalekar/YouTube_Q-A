import { getEncoding } from 'js-tiktoken';

const encoder = getEncoding('cl100k_base'); // same tokenizer family as OpenAI embedding models

const TARGET_TOKENS = 180;   // small chunks, per your choice
const OVERLAP_CUES = 2;      // carry last 2 cues into next chunk

function countTokens(text) {
  return encoder.encode(text).length;
}

/**
 * @param {Array<{start:number, end:number, text:string}>} cues
 * @returns {Array<{start:number, end:number, text:string}>}
 */
export function chunkCues(cues) {
  const chunks = [];
  let current = [];
  let currentTokens = 0;
  for (let i = 0; i < cues.length; i++) {
    const cue = cues[i];
    const cueTokens = countTokens(cue.text);

    if (currentTokens + cueTokens > TARGET_TOKENS && current.length > 0) {
      chunks.push(buildChunk(current));

      const overlapCues = current.slice(-OVERLAP_CUES);
      current = [...overlapCues];
      currentTokens = overlapCues.reduce((sum, c) => sum + countTokens(c.text), 0);
    }

    current.push(cue);
    currentTokens += cueTokens;
  }

  if (current.length > 0) {
    chunks.push(buildChunk(current));
  }

  return chunks;
}

function buildChunk(cueGroup) {
  return {
    start: cueGroup[0].start,
    end: cueGroup[cueGroup.length - 1].end,
    text: cueGroup.map((c) => c.text).join(' ').replace(/\s+/g, ' ').trim(),
    tokenCount: countTokens(cueGroup.map((c) => c.text).join(' ')),
  };
}