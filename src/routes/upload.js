import express from 'express';
import multer from 'multer';
import { parseTranscript } from '../parsers/transcriptParser.js';
import { chunkCues } from '../chunkers/cueChunkers.js';
import { embedTexts } from '../services/embeddingService.js';
import { ingestChunks } from '../services/ingestService.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = express.Router();

const upload = multer({ storage: multer.memoryStorage() });

router.post('/upload', requireAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded. Field name must be "file".' });
    }

    const filename = req.file.originalname;
    if (!filename.endsWith('.srt') && !filename.endsWith('.vtt')) {
      return res.status(400).json({ error: 'Only .srt or .vtt files are supported.' });
    }

    const cues = parseTranscript(req.file.buffer);
    const chunks = chunkCues(cues);

    const { videoId, chunkCount } = await ingestChunks(filename, chunks, req.userId);

    return res.status(200).json({
      filename,
      videoId,
      cueCount: cues.length,
      chunkCount,
    });
  } catch (err) {
    console.error('Parse error:', err);
    return res.status(500).json({ error: 'Failed to parse transcript file.' });
  }
});

router.get('/test-embed', async (req, res) => {
    try {
      const vectors = await embedTexts(['hello world', 'testing embeddings']);
      res.json({ count: vectors.length, dimensions: vectors[0].length });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  })

  import { pool } from '../db/pool.js';

router.get('/test-db', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ connected: true, time: result.rows[0].now });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

export default router;