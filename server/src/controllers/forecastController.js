const forecastService = require('../services/forecastService');

async function get(req, res) {
  res.json(await forecastService.getForecast(req.query.date, req.query.mealType));
}

module.exports = { get };
