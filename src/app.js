import 'dotenv/config';
import express from 'express';
import uploadRoute from './routes/upload.js';
import questionRoute from './routes/question.js';
import { ensureCollection } from './services/qdrantService.js';
import cookieParser from 'cookie-parser';
import passport from './auth/passport.js';
import authRoute from './routes/auth.js';
import chatRoute from './routes/chat.js';

import cors from 'cors';

await ensureCollection(); // ensure collection exists in Qdrant else create it

const app = express();
const PORT = 3000;

app.use(cookieParser());

app.use(express.json());

app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true, // required so cookies are allowed cross-origin
  }));

app.use('/api', uploadRoute);

app.use('/api', questionRoute);

app.use('/api', chatRoute);

app.use(passport.initialize());
app.use('/api', authRoute);

app.get('/', (req, res) => {
  res.send('Video QA backend is running.');
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});