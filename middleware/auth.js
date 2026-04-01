/**
 * middleware/auth.js — JWT verification middleware
 *
 * Extracts the Bearer token from the Authorization header,
 * verifies it, and attaches the decoded payload to req.user.
 * Rejects requests with 401 if the token is missing or invalid.
 */

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('Missing JWT_SECRET in environment variables.');
}

/**
 * verifyToken middleware
 * Usage: router.use(verifyToken)  or  router.get('/path', verifyToken, handler)
 */
function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];

  // Expect: "Bearer <token>"
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized — token missing' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // e.g. { username, iat, exp }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Unauthorized — invalid or expired token' });
  }
}

module.exports = { verifyToken };
