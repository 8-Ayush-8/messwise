const attendanceService = require('../services/attendanceService');

async function save(req, res) {
  res.json({ log: await attendanceService.save(req.user.id, req.body) });
}

async function list(req, res) {
  res.json({ logs: await attendanceService.list(req.query) });
}

module.exports = { save, list };
