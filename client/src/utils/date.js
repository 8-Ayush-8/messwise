// The client's one place for dates. Days are "YYYY-MM-DD" strings.
const TIME_ZONE = 'Asia/Kolkata';
const DAY_MS = 24 * 60 * 60 * 1000;

// Today's date in India, whatever time zone the device is in.
export const todayInKolkata = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

export const addDays = (day, count) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + count * DAY_MS).toISOString().slice(0, 10);

// The server sends days as "2026-12-24T00:00:00.000Z".
export const toDay = (value) => value.slice(0, 10);

const format = (day, options) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', ...options }).format(
    new Date(`${day}T00:00:00Z`)
  );

// "Thu, 24 Dec"
export const dayLabel = (day) =>
  format(day, { weekday: 'short', day: 'numeric', month: 'short' });

// "24 Dec"
export const shortDay = (day) => format(day, { day: 'numeric', month: 'short' });
