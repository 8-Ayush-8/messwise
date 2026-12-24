const rsvpService = require('../services/rsvpService');

async function save(req, res) {
  res.json({ rsvp: await rsvpService.save(req.user.id, req.body) });
}

async function listMine(req, res) {
  res.json({ rsvps: await rsvpService.listMine(req.user.id) });
}

async function summary(req, res) {
  res.json(await rsvpService.summary(req.query.date));
}

module.exports = { save, listMine, summary };
