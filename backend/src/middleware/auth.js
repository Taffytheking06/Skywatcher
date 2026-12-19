const crypto = require('crypto');
const pool = require('../config/db');
const { COOKIE_NAME } = require('../config/auth');
const { readSession } = require('../utils/token');

// Blocks the request unless the cookie holds a valid session for an Active account
async function requireAuth(req, res, next) {
  try {
    const token = req.cookies && req.cookies[COOKIE_NAME];
    const session = typeof token === 'string' ? readSession(token) : null;
    if (!session) {
      return res.status(401).json({ error: 'Please log in' });
    }

    // Checked in the database every time, so suspended accounts lose access at once
    const result = await pool.query(
      'SELECT citizen_id, full_name, email, account_status FROM Citizens WHERE citizen_id = $1',
      [session.sub]
    );
    const citizen = result.rows[0];
    if (!citizen || citizen.account_status !== 'Active') {
      return res.status(401).json({ error: 'Please log in' });
    }

    req.citizen = citizen;
    req.csrfToken = session.csrf;
    next();
  } catch (err) {
    next(err);
  }
}

// For requests that change data: the X-CSRF-Token header must match the session's token
function requireCsrf(req, res, next) {
  const sent = req.get('X-CSRF-Token');
  const expected = req.csrfToken;
  if (typeof sent !== 'string' || typeof expected !== 'string') {
    return res.status(403).json({ error: 'Invalid CSRF token' });
  }
  const a = Buffer.from(sent);
  const b = Buffer.from(expected);
  // Constant-time comparison, so timing cannot leak the token
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(403).json({ error: 'Invalid CSRF token' });
  }
  next();
}

module.exports = { requireAuth, requireCsrf };