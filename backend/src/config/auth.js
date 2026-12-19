const secret = process.env.JWT_SECRET;

// Refuse to start with a missing or weak secret
if (!secret || secret.length < 32) {
  throw new Error('JWT_SECRET must be set in .env and be at least 32 characters long');
}

module.exports = {
  JWT_SECRET: secret,
  COOKIE_NAME: 'sw_session',
  SESSION_HOURS: 2,
};