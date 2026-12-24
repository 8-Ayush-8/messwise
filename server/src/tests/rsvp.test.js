const RSVP = require('../models/RSVP');
const { as, day } = require('./helpers/api');
const { startTestDB, clearTestDB, stopTestDB } = require('./helpers/db');
const { addStudents } = require('./helpers/students');

beforeAll(startTestDB, 120000);
afterEach(async () => {
  jest.useRealTimers();
  await clearTestDB();
});
afterAll(stopTestDB);

const rsvp = (extra = {}) => ({ date: day(1), mealType: 'lunch', status: 'yes', ...extra });

describe('roles', () => {
  test('only students can RSVP or list their own', async () => {
    expect((await as(null).post('/api/rsvp').send(rsvp())).status).toBe(401);
    expect((await as('manager').post('/api/rsvp').send(rsvp())).status).toBe(403);
    expect((await as('manager').get('/api/rsvp/me')).status).toBe(403);
  });

  test('only managers can see the summary', async () => {
    expect((await as('student').get(`/api/rsvp/summary?date=${day()}`)).status).toBe(403);
  });
});

describe('date rules', () => {
  test.each([
    [-1, 400],
    [0, 200],
    [5, 200],
  ])('a date %i days from today gives %i', async (offset, status) => {
    const res = await as('student').post('/api/rsvp').send(rsvp({ date: day(offset) }));
    expect(res.status).toBe(status);
  });

  test('"today" is the date in India, not in UTC', async () => {
    // Fake only the clock: 20:00 UTC on the 24th is the 25th in India.
    jest.useFakeTimers({
      now: new Date('2026-12-24T20:00:00Z'),
      doNotFake: [
        'nextTick', 'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval',
        'setTimeout', 'clearTimeout', 'hrtime', 'performance', 'queueMicrotask',
      ],
    });
    const student = as('student');

    const old = await student.post('/api/rsvp').send(rsvp({ date: '2026-12-24' }));
    const current = await student.post('/api/rsvp').send(rsvp({ date: '2026-12-25' }));

    expect(old.status).toBe(400);
    expect(current.status).toBe(200);
  });
});

test('sending it again updates the old answer', async () => {
  const student = as('student');
  await student.post('/api/rsvp').send(rsvp());
  const res = await student.post('/api/rsvp').send(rsvp({ status: 'no' }));

  expect(res.body.rsvp.status).toBe('no');
  expect(await RSVP.countDocuments()).toBe(1);
  expect((await student.get('/api/rsvp/me')).body.rsvps).toHaveLength(1);
});

test('a student sees only their own RSVPs', async () => {
  await as('student').post('/api/rsvp').send(rsvp());
  expect((await as('student').get('/api/rsvp/me')).body.rsvps).toEqual([]);
});

test('the manager sees the yes count per meal', async () => {
  await as('student').post('/api/rsvp').send(rsvp());
  await as('student').post('/api/rsvp').send(rsvp());
  await as('student').post('/api/rsvp').send(rsvp({ status: 'no' }));
  await as('student').post('/api/rsvp').send(rsvp({ mealType: 'dinner' }));

  const res = await as('manager').get(`/api/rsvp/summary?date=${day(1)}`);
  expect(res.body.yes).toEqual({ breakfast: 0, lunch: 2, dinner: 1 });
  expect(res.body.answered).toEqual({ breakfast: 0, lunch: 3, dinner: 1 });
});

test('the summary capacity rises when a new student registers', async () => {
  await addStudents(2);
  const manager = as('manager');
  const capacity = async () =>
    (await manager.get(`/api/rsvp/summary?date=${day(1)}`)).body.capacity;
  expect(await capacity()).toBe(2);

  const res = await as(null)
    .post('/api/auth/register')
    .send({ name: 'New', email: 'new@example.com', password: 'password123' });

  expect(res.status).toBe(201);
  expect(await capacity()).toBe(3);
});

test.each([{ status: 'maybe' }, { mealType: 'snack' }, { date: 'tomorrow' }, { date: undefined }])(
  'refuses %p',
  async (change) => {
    const res = await as('student').post('/api/rsvp').send(rsvp(change));
    expect(res.status).toBe(400);
  }
);
