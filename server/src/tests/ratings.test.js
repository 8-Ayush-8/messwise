const Rating = require('../models/Rating');
const { as, day } = require('./helpers/api');
const { startTestDB, clearTestDB, stopTestDB } = require('./helpers/db');

beforeAll(startTestDB, 120000);
afterEach(clearTestDB);
afterAll(stopTestDB);

const rating = (extra = {}) => ({ date: day(0), mealType: 'lunch', score: 4, ...extra });

test('only students rate, and only managers see averages', async () => {
  expect((await as(null).post('/api/ratings').send(rating())).status).toBe(401);
  expect((await as('manager').post('/api/ratings').send(rating())).status).toBe(403);
  expect((await as('student').get('/api/ratings')).status).toBe(403);
});

test.each([
  [-5, 200],
  [0, 200],
  [1, 400],
])('a date %i days from today gives %i', async (offset, status) => {
  const res = await as('student').post('/api/ratings').send(rating({ date: day(offset) }));
  expect(res.status).toBe(status);
});

test.each([
  { score: 0 },
  { score: 6 },
  { score: 3.5 },
  { score: '4' },
  { comment: 'x'.repeat(501) },
  { comment: { text: 'no' } },
  { mealType: 'snack' },
])('refuses %p', async (change) => {
  const res = await as('student').post('/api/ratings').send(rating(change));
  expect(res.status).toBe(400);
});

test('rating again replaces the old rating', async () => {
  const student = as('student');
  await student.post('/api/ratings').send(rating({ comment: 'Fine' }));
  const res = await student.post('/api/ratings').send(rating({ score: 2 }));

  expect(res.body.rating).toMatchObject({ score: 2, comment: '' });
  expect(await Rating.countDocuments()).toBe(1);
});

test('a student sees only their own ratings, by date range', async () => {
  const student = as('student');
  await student.post('/api/ratings').send(rating({ date: day(-10) }));
  await student.post('/api/ratings').send(rating({ score: 5 }));
  await as('student').post('/api/ratings').send(rating());

  const res = await student.get(`/api/ratings/me?from=${day(-6)}&to=${day(0)}`);
  expect(res.body.ratings).toHaveLength(1);
  expect(res.body.ratings[0].score).toBe(5);
  expect((await as('manager').get('/api/ratings/me')).status).toBe(403);
});

test('the manager sees averages per day and meal, with filters', async () => {
  for (const score of [5, 4, 4]) await as('student').post('/api/ratings').send(rating({ score }));
  await as('student').post('/api/ratings').send(rating({ date: day(-1), mealType: 'dinner' }));
  const manager = as('manager');

  const all = await manager.get('/api/ratings');
  expect(all.body.ratings).toEqual([
    { date: day(-1), mealType: 'dinner', average: 4, count: 1 },
    { date: day(0), mealType: 'lunch', average: 4.33, count: 3 },
  ]);
  const filtered = await manager.get(`/api/ratings?date=${day(0)}&mealType=lunch`);
  expect(filtered.body.ratings).toHaveLength(1);
  expect((await manager.get('/api/ratings?date=yesterday')).status).toBe(400);
});
