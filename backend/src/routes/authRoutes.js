const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { register } = require('../controllers/authController');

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

module.exports = router;