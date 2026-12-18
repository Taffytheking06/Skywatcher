const pool = require('../config/db');
const { hashPassword } = require('../utils/password');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9]{10,15}$/;

// Checks every field and returns cleaned values, or { error }
function validateRegistration(body) {
  const b = body && typeof body === 'object' ? body : {};
  const fullName = typeof b.full_name === 'string' ? b.full_name.trim() : '';
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  const phone = typeof b.phone === 'string' && b.phone.trim() !== '' ? b.phone.trim() : null;
  const password = typeof b.password === 'string' ? b.password : '';

  if (fullName.length < 1 || fullName.length > 100) {
    return { error: 'Name must be 1 to 100 characters' };
  }
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    return { error: 'Please enter a valid email address' };
  }
  if (phone !== null && !PHONE_RE.test(phone)) {
    return { error: 'Phone must be 10 to 15 digits, optionally starting with +' };
  }
  // Maximum length stops people sending huge passwords to slow the server
  if (password.length < 8 || password.length > 128) {
    return { error: 'Password must be 8 to 128 characters' };
  }
  return { fullName, email, phone, password };
}

async function register(req, res) {
  const v = validateRegistration(req.body);
  if (v.error) {
    return res.status(400).json({ error: v.error });
  }

  try {
    const passwordHash = await hashPassword(v.password);

    // $1..$4 are placeholders: the values are never joined into the SQL text,
    // which is what prevents SQL injection
    const result = await pool.query(
      `INSERT INTO Citizens (full_name, email, phone, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING citizen_id, full_name, email, created_at`,
      [v.fullName, v.email, v.phone, passwordHash]
    );

    // The hash is never sent back
    res.status(201).json({ citizen: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      // 23505 = unique violation: the email already exists
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    console.error('Register error:', err.message); // details stay in the terminal
    res.status(500).json({ error: 'Could not create the account' });
  }
}

module.exports = { register };