/**
 * routes/auth.js — Authentication routes
 *
 * POST /auth/login
 *   Accepts username + password, returns a signed JWT.
 *   In production, validate against a real user store / hashed passwords.
 */

const express = require('express');
const jwt     = require('jsonwebtoken');

const router     = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRY = process.env.JWT_EXPIRY || '8h';

// Demo credentials — replace with DB lookup + bcrypt in production
const DEMO_USER     = process.env.DEMO_USERNAME || 'admin';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'admin123';

/**
 * POST /auth/login
 * Body: { username, password }
 * Returns: { token, expiresIn }
 */
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'username and password are required' });
  }

  // ⚠️  Replace this with a real DB lookup + bcrypt.compare() in production
  if (username !== DEMO_USER || password !== DEMO_PASSWORD) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: JWT_EXPIRY });

  res.json({
    token,
    expiresIn: JWT_EXPIRY,
    message: 'Login successful',
  });
});

module.exports = router;
