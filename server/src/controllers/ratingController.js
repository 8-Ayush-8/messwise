const ratingService = require('../services/ratingService');

async function save(req, res) {
  res.json({ rating: await ratingService.save(req.user.id, req.body) });
}

async function averages(req, res) {
  res.json({ ratings: await ratingService.averages(req.query) });
}

module.exports = { save, averages };
