import bcrypt from 'bcrypt';
import { pool } from '../db/pool.js';

const SALT_ROUNDS = 10;

export async function signup(email, password, name) {
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    throw new Error('An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const result = await pool.query(
    'INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3) RETURNING id, email, name',
    [email, name, passwordHash]
  );

  return result.rows[0];
}

export async function login(email, password) {
  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = result.rows[0];

  if (!user || !user.password_hash) {
    // Either no account, or account exists but was created via Google (no password set)
    throw new Error('Invalid email or password.');
  }

  const passwordMatches = await bcrypt.compare(password, user.password_hash);
  if (!passwordMatches) {
    throw new Error('Invalid email or password.');
  }

  return { id: user.id, email: user.email, name: user.name };
}