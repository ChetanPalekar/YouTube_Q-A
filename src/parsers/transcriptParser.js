import { parseSync } from 'subtitle';

/**
 * @param {Buffer} fileBuffer - raw uploaded file
 * @returns {Array<{start: number, end: number, text: string}>}
 */
export function parseTranscript(fileBuffer) {
  const content = fileBuffer.toString('utf-8');
  const nodes = parseSync(content);

  return nodes
    .filter((n) => n.type === 'cue')
    .map((n) => ({
      start: n.data.start / 1000, // ms -> seconds
      end: n.data.end / 1000,
      text: n.data.text.replace(/<[^>]*>/g, '').trim(), // strip inline tags like <b>
    }))
    .filter((cue) => cue.text.length > 0);
}