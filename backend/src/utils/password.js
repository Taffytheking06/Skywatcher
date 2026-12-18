const argon2 = require('argon2');

// OWASP minimum for Argon2id: 19 MiB memory, 2 iterations, 1 lane.
// argon2 creates a fresh random salt for every password automatically.
const OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456, // in KiB, which is 19 MiB
  timeCost: 2,
  parallelism: 1,
};

function hashPassword(password) {
  return argon2.hash(password, OPTIONS);
}

// Returns true or false; never throws for a malformed hash
async function verifyPassword(hash, password) {
  try {
    return await argon2.verify(hash, password);
  } catch (e) {
    return false;
  }
}

module.exports = { hashPassword, verifyPassword };