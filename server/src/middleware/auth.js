const { verifyToken } = require('../utils/jwt');
const { HttpError } = require('./errorHandler');

// Checks the "Authorization: Bearer <token>" header and sets req.user.
function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new HttpError(401, 'Login required'));
  }

  try {
    const payload = verifyToken(token);
    req.user = { id: payload.sub, role: payload.role };
  } catch {
    return next(new HttpError(401, 'Invalid or expired token'));
  }

  return next();
}

// Use after authenticate, for example requireRole('manager').
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new HttpError(401, 'Login required'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new HttpError(403, 'You are not allowed to do this'));
    }
    return next();
  };
}

module.exports = { authenticate, requireRole };
