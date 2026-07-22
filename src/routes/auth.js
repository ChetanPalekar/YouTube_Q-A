import express from 'express';
import passport from '../auth/passport.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { signup, login } from '../services/authService.js';
import { pool } from '../db/pool.js';
import { issueTokenCookie } from '../auth/issueToken.js';

const router = express.Router();

router.get(
    '/auth/google',
    passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);

router.get(
    '/auth/google/callback',
    passport.authenticate('google', { session: false, failureRedirect: '/' }),
    (req, res) => {
        const user = req.user;

        issueTokenCookie(res, user);

        res.redirect(process.env.FRONTEND_URL);
    }
);

router.get('/auth/logout', (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    });
    res.status(200).json({ message: 'Logged out' });
});

router.get('/auth/me', requireAuth, async (req, res) => {
    const { rows } = await pool.query('SELECT id, email, name FROM users WHERE id = $1', [req.userId]);
    res.json(rows[0]);
});

router.post('/auth/signup', async (req, res) => {
    try {
        const { email, password, name } = req.body;

        if (!email || !password || !name) {
            return res.status(400).json({ error: 'email, password, and name are required.' });
        }

        const user = await signup(email, password, name);

        issueTokenCookie(res, user);

        res.status(201).json({ id: user.id, email: user.email, name: user.name });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

router.post('/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'email and password are required.' });
        }

        const user = await login(email, password);

        issueTokenCookie(res, user);

        res.status(200).json({ id: user.id, email: user.email, name: user.name });
    } catch (err) {
        res.status(401).json({ error: err.message });
    }
});

export default router;