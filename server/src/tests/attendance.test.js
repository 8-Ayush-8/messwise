const AttendanceLog = require('../models/AttendanceLog');
const { as, day } = require('./helpers/api');
const { startTestDB, clearTestDB, stopTestDB } = require('./helpers/db');
const { addStudents } = require('./helpers/students');

beforeAll(startTestDB, 120000);
// Attendance cannot be above the number of students, so there must be some.
beforeEach(() => addStudents(50));
afterEach(clearTestDB);
afterAll(stopTestDB);

const URL = '/api/manager/attendance';
const log = (extra = {}) => ({
  date: day(0),
  mealType: 'lunch',
  actualCount: 40,
  wasteKg: 2.5,
  ...extra,
});

test('is for managers only', async () => {
  expect((await as(null).get(URL)).status).toBe(401);
  expect((await as('student').get(URL)).status).toBe(403);
  expect((await as('student').post(URL).send(log())).status).toBe(403);
});

test.each([
  [-3, 200],
  [0, 200],
  [1, 400],
])('a date %i days from today gives %i', async (offset, status) => {
  const res = await as('manager').post(URL).send(log({ date: day(offset) }));
  expect(res.status).toBe(status);
});

test.each([
  { actualCount: 51 },
  { actualCount: -1 },
  { actualCount: 10.5 },
  { actualCount: '40' },
  { wasteKg: -0.1 },
  { wasteKg: undefined },
  { mealType: 'snack' },
])('refuses %p', async (change) => {
  const res = await as('manager').post(URL).send(log(change));
  expect(res.status).toBe(400);
});

test('with 61 students, 61 is saved and 62 is refused', async () => {
  await addStudents(11); // 50 + 11 = 61; the manager is not counted
  const manager = as('manager');

  expect((await manager.post(URL).send(log({ actualCount: 61 }))).status).toBe(200);
  const res = await manager.post(URL).send(log({ actualCount: 62 }));

  expect(res.status).toBe(400);
  expect(res.body.error.message).toBe(
    'actualCount cannot be more than the number of students (61)'
  );
  expect((await AttendanceLog.findOne()).actualCount).toBe(61);
});

test('counts expectedCount from yes RSVPs and ignores the client value', async () => {
  for (const status of ['yes', 'yes', 'no']) {
    await as('student').post('/api/rsvp').send({ date: day(0), mealType: 'lunch', status });
  }
  const res = await as('manager').post(URL).send(log({ expectedCount: 55 }));

  expect(res.body.log).toMatchObject({ expectedCount: 2, actualCount: 40, wasteKg: 2.5 });
});

test('logging a meal again corrects the old log', async () => {
  const manager = as('manager');
  await manager.post(URL).send(log());
  await manager.post(URL).send(log({ actualCount: 45 }));

  expect(await AttendanceLog.countDocuments()).toBe(1);
  expect((await AttendanceLog.findOne()).actualCount).toBe(45);
});

test('lists by date range, in day and meal order', async () => {
  const manager = as('manager');
  await manager.post(URL).send(log({ date: day(-5) }));
  await manager.post(URL).send(log({ mealType: 'dinner' }));
  await manager.post(URL).send(log({ mealType: 'lunch' }));

  const res = await manager.get(`${URL}?from=${day(-1)}&to=${day(0)}`);
  expect(res.body.logs.map((l) => l.mealType)).toEqual(['lunch', 'dinner']);
  expect((await manager.get(URL)).body.logs).toHaveLength(3);
  expect((await manager.get(`${URL}?from=bad`)).status).toBe(400);
});
