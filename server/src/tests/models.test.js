const mongoose = require('mongoose');
const User = require('../models/User');
const Menu = require('../models/Menu');
const RSVP = require('../models/RSVP');
const Rating = require('../models/Rating');
const AttendanceLog = require('../models/AttendanceLog');
const { HOSTEL_CAPACITY } = require('../config/constants');
const { startTestDB, clearTestDB, stopTestDB } = require('./helpers/db');

beforeAll(startTestDB, 120000); // the first run downloads MongoDB
afterEach(clearTestDB);
afterAll(stopTestDB);

const id = new mongoose.Types.ObjectId();
const DUPLICATE = { code: 11000 };
// Same day, different times: still counts as a duplicate.
const MORNING = '2026-12-01T03:00:00Z';
const EVENING = '2026-12-01T18:00:00Z';

const log = (extra) => ({
  date: MORNING,
  mealType: 'lunch',
  expectedCount: 40,
  actualCount: 38,
  wasteKg: 2.5,
  loggedBy: id,
  ...extra,
});

describe('unique indexes', () => {
  test('User email, ignoring capital letters', async () => {
    const user = { name: 'A', password: 'hash' };
    await User.create({ ...user, email: 'a@example.com' });
    await expect(User.create({ ...user, email: 'A@Example.com' })).rejects.toMatchObject(DUPLICATE);
  });

  test('one Menu per date', async () => {
    await Menu.create({ date: MORNING, meals: [], createdBy: id });
    await expect(Menu.create({ date: EVENING, meals: [], createdBy: id })).rejects.toMatchObject(
      DUPLICATE
    );
  });

  test('one RSVP per user, date and meal', async () => {
    const rsvp = { user: id, mealType: 'lunch', status: 'yes' };
    await RSVP.create({ ...rsvp, date: MORNING });
    await expect(RSVP.create({ ...rsvp, date: EVENING })).rejects.toMatchObject(DUPLICATE);
    await expect(RSVP.create({ ...rsvp, date: MORNING, mealType: 'dinner' })).resolves.toBeDefined();
  });

  test('one Rating per user, date and meal', async () => {
    const rating = { user: id, mealType: 'lunch', score: 4 };
    await Rating.create({ ...rating, date: MORNING });
    await expect(Rating.create({ ...rating, date: EVENING })).rejects.toMatchObject(DUPLICATE);
  });

  test('one AttendanceLog per date and meal', async () => {
    await AttendanceLog.create(log());
    await expect(AttendanceLog.create(log({ date: EVENING }))).rejects.toMatchObject(DUPLICATE);
  });
});

describe('value limits', () => {
  test('actualCount may equal the hostel capacity', async () => {
    await expect(
      AttendanceLog.create(log({ actualCount: HOSTEL_CAPACITY }))
    ).resolves.toBeDefined();
  });

  test.each([HOSTEL_CAPACITY + 1, -1, 10.5])('actualCount %p is rejected', async (actualCount) => {
    await expect(AttendanceLog.create(log({ actualCount }))).rejects.toThrow('actualCount');
  });

  test.each([0, 6, 2.5])('rating score %p is rejected', async (score) => {
    await expect(
      Rating.create({ user: id, date: MORNING, mealType: 'lunch', score })
    ).rejects.toThrow('score');
  });
});
