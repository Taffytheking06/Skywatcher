const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { register, login, logout, me } = require('../controllers/authController');
const { requireAuth, requireCsrf } = require('../middleware/auth');

const router = express.Router();

// Stricter than the general limit: 10 attempts per 15 minutes per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again later.' },
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', requireAuth, requireCsrf, logout);
router.get('/me', requireAuth, me);

module.exports = router;