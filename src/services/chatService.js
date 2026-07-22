import { pool } from '../db/pool.js';

export async function createSession(userId) {
  const result = await pool.query(
    'INSERT INTO chat_sessions (user_id, title) VALUES ($1, $2) RETURNING *',
    [userId, 'New chat']
  );
  return result.rows[0];
}

export async function listSessions(userId) {
  const result = await pool.query(
    'SELECT id, title, created_at, updated_at FROM chat_sessions WHERE user_id = $1 ORDER BY updated_at DESC',
    [userId]
  );
  return result.rows;
}

export async function getSessionMessages(sessionId, userId) {
  // Verify the session belongs to this user before returning anything
  const session = await pool.query(
    'SELECT id FROM chat_sessions WHERE id = $1 AND user_id = $2',
    [sessionId, userId]
  );
  if (session.rows.length === 0) {
    throw new Error('Session not found.');
  }

  const messages = await pool.query(
    'SELECT id, role, content, source, timestamps, created_at FROM chat_messages WHERE session_id = $1 ORDER BY created_at ASC',
    [sessionId]
  );
  return messages.rows;
}

export async function addMessage(sessionId, role, content, source = null, timestamps = null) {
  const result = await pool.query(
    `INSERT INTO chat_messages (session_id, role, content, source, timestamps)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [sessionId, role, content, source, timestamps ? JSON.stringify(timestamps) : null]
  );

  // bump updated_at on the session so session list sorts by recent activity
  await pool.query('UPDATE chat_sessions SET updated_at = now() WHERE id = $1', [sessionId]);

  return result.rows[0];
}

export async function maybeSetTitle(sessionId, firstQuestion) {
  // Only set title if it's still the default — avoids overwriting on later messages
  const session = await pool.query('SELECT title FROM chat_sessions WHERE id = $1', [sessionId]);
  if (session.rows[0]?.title === 'New chat') {
    const title = firstQuestion.slice(0, 60); // simple truncation for now
    await pool.query('UPDATE chat_sessions SET title = $1 WHERE id = $2', [title, sessionId]);
  }
}