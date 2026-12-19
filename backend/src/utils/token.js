const jwt = require('jsonwebtoken');
const { JWT_SECRET, SESSION_HOURS } = require('../config/auth');

// The token carries the citizen id and a CSRF token, and expires after SESSION_HOURS
function signSession(citizenId, csrfToken) {
  return jwt.sign({ sub: String(citizenId), csrf: csrfToken }, JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: `${SESSION_HOURS}h`,
  });
}

// Returns the payload, or null for any invalid, tampered or expired token.
// The algorithms whitelist stops an attacker choosing a weaker algorithm.
function readSession(token) {
  try {
    return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
  } catch (e) {
    return null;
  }
}

module.exports = { signSession, readSession };