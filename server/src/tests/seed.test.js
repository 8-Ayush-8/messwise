const bcrypt = require('bcryptjs');
const AttendanceLog = require('../models/AttendanceLog');
const Menu = require('../models/Menu');
const Rating = require('../models/Rating');
const RSVP = require('../models/RSVP');
const User = require('../models/User');
const {
  seedDatabase,
  loginSummary,
  studentEmail,
  STUDENT_COUNT,
  DEMO_PASSWORD,
  MANAGER_EMAIL,
} = require('../services/seedService');
const { todayInKolkata, addDays } = require('../utils/date');
const { startTestDB, clearTestDB, stopTestDB } = require('./helpers/db');

// 20:00 UTC on 24 December is already 25 December in India.
const NOW = new Date('2026-12-24T20:00:00Z');
const TODAY = new Date('2026-12-25T00:00:00Z');

jest.setTimeout(120000);

let counts;

beforeAll(async () => {
  await startTestDB();
  counts = await seedDatabase({ now: NOW });
});
afterAll(stopTestDB);

const snapshot = async () => ({
  logs: await AttendanceLog.find()
    .sort({ date: 1, mealType: 1 })
    .select('-_id date mealType expectedCount actualCount wasteKg')
    .lean(),
  menus: await Menu.find().sort({ date: 1 }).select('-_id date meals').lean(),
});

test('today is the date in Asia/Kolkata', () => {
  expect(todayInKolkata(NOW)).toEqual(TODAY);
  expect(todayInKolkata(new Date('2026-12-24T18:29:00Z'))).toEqual(addDays(TODAY, -1));
});

test('creates the expected number of records', async () => {
  expect(counts).toMatchObject({ users: 61, menus: 97, attendanceLogs: 270 });
  expect(await User.countDocuments({ role: 'manager' })).toBe(1);
  expect(await User.countDocuments({ role: 'student' })).toBe(STUDENT_COUNT);
  expect(await RSVP.countDocuments()).toBe(counts.rsvps);
  expect(await Rating.countDocuments()).toBe(counts.ratings);
  expect(counts.ratings).toBeGreaterThan(0);
});

test('covers 90 past days and 7 days starting today', async () => {
  const menus = await Menu.find().sort({ date: 1 });
  expect(menus[0].date).toEqual(addDays(TODAY, -90));
  expect(menus[96].date).toEqual(addDays(TODAY, 6));
  expect(await RSVP.countDocuments({ date: { $gte: TODAY } })).toBeGreaterThan(0);
  expect(await Rating.countDocuments({ date: { $gte: TODAY } })).toBe(0);
  expect(await AttendanceLog.countDocuments({ date: { $gte: TODAY } })).toBe(0);
});

test('about 90% of students answer, for past and upcoming meals alike', async () => {
  const share = async (filter, meals) => (await RSVP.countDocuments(filter)) / (meals * STUDENT_COUNT);
  const past = await share({ date: { $lt: TODAY } }, 90 * 3);
  const upcoming = await share({ date: { $gte: TODAY } }, 7 * 3);

  for (const value of [past, upcoming]) {
    expect(value).toBeGreaterThan(0.87);
    expect(value).toBeLessThan(0.93);
  }
});

test('attendance never goes above the capacity, and matches the RSVPs', async () => {
  const logs = await AttendanceLog.find().lean();
  const yes = await RSVP.aggregate([
    { $match: { status: 'yes' } },
    { $group: { _id: { date: '$date', mealType: '$mealType' }, n: { $sum: 1 } } },
  ]);
  const yesByMeal = new Map(yes.map((r) => [`${r._id.date.toISOString()} ${r._id.mealType}`, r.n]));

  for (const log of logs) {
    expect(log.actualCount).toBeGreaterThanOrEqual(0);
    expect(log.actualCount).toBeLessThanOrEqual(STUDENT_COUNT);
    expect(log.expectedCount).toBe(yesByMeal.get(`${log.date.toISOString()} ${log.mealType}`));
  }
});

test('has a weekday pattern', async () => {
  const logs = await AttendanceLog.find({ mealType: 'dinner' }).lean();
  const average = (day) => {
    const values = logs.filter((l) => l.date.getUTCDay() === day).map((l) => l.actualCount);
    return values.reduce((a, b) => a + b, 0) / values.length;
  };
  expect(average(3)).toBeGreaterThan(average(5) + 5); // Wednesday above Friday
});

test('demo accounts have a hashed password that works', async () => {
  const manager = await User.findOne({ email: MANAGER_EMAIL }).select('+password');
  expect(manager.password).not.toBe(DEMO_PASSWORD);
  expect(await bcrypt.compare(DEMO_PASSWORD, manager.password)).toBe(true);
});

const passwordWorks = async (email, password) => {
  const user = await User.findOne({ email }).select('+password');
  return bcrypt.compare(password, user.password);
};

describe('MANAGER_PASSWORD', () => {
  const PRIVATE = 'private-pass-1234';

  test('is used for the manager only', async () => {
    await seedDatabase({ now: NOW, reset: true, managerPassword: PRIVATE });

    expect(await passwordWorks(MANAGER_EMAIL, PRIVATE)).toBe(true);
    expect(await passwordWorks(MANAGER_EMAIL, DEMO_PASSWORD)).toBe(false);
    for (const n of [1, STUDENT_COUNT]) {
      expect(await passwordWorks(studentEmail(n), DEMO_PASSWORD)).toBe(true);
      expect(await passwordWorks(studentEmail(n), PRIVATE)).toBe(false);
    }
  });

  test('when empty, the manager keeps the demo password', async () => {
    await seedDatabase({ now: NOW, reset: true, managerPassword: '' });
    expect(await passwordWorks(MANAGER_EMAIL, DEMO_PASSWORD)).toBe(true);
  });

  test.each([
    ['too short', 'elevenchars'],
    ['too long', 'x'.repeat(73)],
  ])('when %s, stops before deleting anything', async (_, managerPassword) => {
    const before = await User.findOne({ email: MANAGER_EMAIL });
    const attempt = seedDatabase({ now: NOW, reset: true, managerPassword });

    await expect(attempt).rejects.toThrow('MANAGER_PASSWORD must be');
    await expect(attempt).rejects.not.toThrow(managerPassword);
    expect((await User.findById(before._id)).email).toBe(MANAGER_EMAIL);
  });

  test('the printed lines never show the private password', () => {
    const lines = loginSummary(true);

    expect(lines).toContain('Manager password: from MANAGER_PASSWORD');
    expect(lines).toContain(`Student password: ${DEMO_PASSWORD}`);
    expect(lines.join('\n')).not.toContain(PRIVATE);
    expect(loginSummary(false)).toContain(`Password for all: ${DEMO_PASSWORD}`);
  });
});

test('refuses to seed a database that has data', async () => {
  await expect(seedDatabase({ now: NOW })).rejects.toThrow('already has data');
  expect(await User.countDocuments()).toBe(61);
});

test('reset replaces the data, and the fixed seed gives the same result', async () => {
  const before = await snapshot();
  await expect(seedDatabase({ now: NOW, reset: true })).resolves.toEqual(counts);
  expect(await snapshot()).toEqual(before);
});

test('seeds an empty database', async () => {
  await clearTestDB();
  await expect(seedDatabase({ now: NOW })).resolves.toEqual(counts);
});
