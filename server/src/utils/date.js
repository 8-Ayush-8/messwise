const TIME_ZONE = 'Asia/Kolkata';
const DAY_MS = 24 * 60 * 60 * 1000;

// Today's calendar date in India, as midnight UTC (how the models store days).
function todayInKolkata(now = new Date()) {
  // The en-CA format is YYYY-MM-DD.
  const day = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  return new Date(`${day}T00:00:00Z`);
}

// Works for days stored at midnight UTC.
const addDays = (date, days) => new Date(date.getTime() + days * DAY_MS);

// A stored day as "YYYY-MM-DD".
const formatDay = (date) => date.toISOString().slice(0, 10);

// A database filter for the days from "from" to "to". Both ends are optional.
function dateRange(from, to) {
  if (!from && !to) return {};
  const range = {};
  if (from) range.$gte = new Date(from);
  if (to) range.$lte = new Date(to);
  return { date: range };
}

module.exports = { todayInKolkata, addDays, formatDay, dateRange };
