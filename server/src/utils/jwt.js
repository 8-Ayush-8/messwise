const jwt = require('jsonwebtoken');

const ALGORITHM = 'HS256';
const EXPIRES_IN = '1d';

function getSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not set');
  }
  return process.env.JWT_SECRET;
}

function signToken({ id, role }) {
  return jwt.sign({ sub: String(id), role }, getSecret(), {
    algorithm: ALGORITHM,
    expiresIn: EXPIRES_IN,
  });
}

// Throws if the token is wrong, changed or expired.
function verifyToken(token) {
  return jwt.verify(token, getSecret(), { algorithms: [ALGORITHM] });
}

module.exports = { signToken, verifyToken };
