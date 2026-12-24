const authService = require('../services/authService');

// Express 5 passes errors from async functions to the error handler by itself.
async function register(req, res) {
  const user = await authService.register(req.body);
  res.status(201).json({ user });
}

async function login(req, res) {
  const result = await authService.login(req.body);
  res.json(result);
}

async function me(req, res) {
  const user = await authService.getUser(req.user.id);
  res.json({ user });
}

module.exports = { register, login, me };
