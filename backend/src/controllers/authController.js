const crypto = require('crypto');
const pool = require('../config/db');
const { hashPassword, verifyPassword } = require('../utils/password');
const { signSession } = require('../utils/token');
const { COOKIE_NAME, SESSION_HOURS } = require('../config/auth');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9]{10,15}$/;

// A real hash to compare against when the email is unknown, so a missing
// account takes about as long to reject as a wrong password
const DUMMY_HASH = hashPassword('placeholder-password-for-timing');

function cookieOptions() {
  return {
    httpOnly: true, // JavaScript on the page cannot read it
    sameSite: 'strict', // not sent on requests started from other sites
    secure: process.env.NODE_ENV === 'production', // https only when deployed
    path: '/',
  };
}

// ---------- register ----------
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
    const result = await pool.query(
      `INSERT INTO Citizens (full_name, email, phone, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING citizen_id, full_name, email, created_at`,
      [v.fullName, v.email, v.phone, passwordHash]
    );
    res.status(201).json({ citizen: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    console.error('Register error:', err.message);
    res.status(500).json({ error: 'Could not create the account' });
  }
}

// ---------- login ----------
async function login(req, res) {
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  const password = typeof b.password === 'string' ? b.password : '';

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const result = await pool.query(
      `SELECT citizen_id, full_name, email, password_hash, account_status
       FROM Citizens WHERE email = $1`,
      [email.slice(0, 254)]
    );
    const citizen = result.rows[0];

    const hash = citizen ? citizen.password_hash : await DUMMY_HASH;
    const passwordOk = await verifyPassword(hash, password.slice(0, 128));

    // One message for every failure, so attackers cannot tell which part was wrong
    if (!citizen || !passwordOk || citizen.account_status !== 'Active') {
      return res.status(401).json({ error: 'Email or password is incorrect' });
    }

    const csrfToken = crypto.randomBytes(32).toString('hex');
    res.cookie(COOKIE_NAME, signSession(citizen.citizen_id, csrfToken), {
      ...cookieOptions(),
      maxAge: SESSION_HOURS * 60 * 60 * 1000,
    });
    res.json({
      citizen: {
        citizen_id: citizen.citizen_id,
        full_name: citizen.full_name,
        email: citizen.email,
      },
      csrf_token: csrfToken,
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Could not log in' });
  }
}

// ---------- logout ----------
function logout(req, res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
  res.json({ message: 'Logged out' });
}

// ---------- who am I ----------
function me(req, res) {
  res.json({
    citizen: {
      citizen_id: req.citizen.citizen_id,
      full_name: req.citizen.full_name,
      email: req.citizen.email,
    },
    csrf_token: req.csrfToken,
  });
}

module.exports = { register, login, logout, me };