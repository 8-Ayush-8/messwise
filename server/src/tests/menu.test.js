const Menu = require('../models/Menu');
const { as, day } = require('./helpers/api');
const { startTestDB, clearTestDB, stopTestDB } = require('./helpers/db');

beforeAll(startTestDB, 120000);
afterEach(clearTestDB);
afterAll(stopTestDB);

const menu = (date = day(1), extra = {}) => ({
  date,
  meals: [{ type: 'lunch', dishes: [{ name: 'Dal' }] }],
  ...extra,
});

describe('roles', () => {
  test('a visitor without a token gets 401', async () => {
    expect((await as(null).get('/api/menu')).status).toBe(401);
  });

  test('a student can view but not change menus', async () => {
    const { body } = await as('manager').post('/api/menu').send(menu());
    const student = as('student');
    const url = `/api/menu/${body.menu._id}`;

    expect((await student.get('/api/menu')).body.menus).toHaveLength(1);
    expect((await student.get(url)).status).toBe(200);
    expect((await student.post('/api/menu').send(menu(day(2)))).status).toBe(403);
    expect((await student.put(url).send(menu())).status).toBe(403);
    expect((await student.delete(url)).status).toBe(403);
  });
});

describe('manager', () => {
  test('creates, edits and deletes a menu', async () => {
    const manager = as('manager');
    const created = await manager.post('/api/menu').send(menu());
    expect(created.status).toBe(201);
    const url = `/api/menu/${created.body.menu._id}`;

    const meals = [{ type: 'dinner', dishes: [{ name: 'Roti' }] }];
    const edited = await manager.put(url).send(menu(day(1), { meals }));
    expect(edited.body.menu.meals[0].dishes[0].name).toBe('Roti');

    expect((await manager.delete(url)).status).toBe(204);
    expect((await manager.get(url)).status).toBe(404);
    expect((await manager.put(url).send(menu())).status).toBe(404);
  });

  test('cannot make two menus for one date', async () => {
    const manager = as('manager');
    await manager.post('/api/menu').send(menu());
    expect((await manager.post('/api/menu').send(menu())).status).toBe(400);
    expect(await Menu.countDocuments()).toBe(1);
  });
});

test('lists menus by date range', async () => {
  const manager = as('manager');
  for (const offset of [-2, 0, 3]) await manager.post('/api/menu').send(menu(day(offset)));

  const res = await as('student').get(`/api/menu?from=${day(-1)}&to=${day(3)}`);
  expect(res.body.menus.map((m) => m.date.slice(0, 10))).toEqual([day(0), day(3)]);
});

describe('validation', () => {
  const lunch = { type: 'lunch', dishes: [{ name: 'Dal' }] };

  test.each([
    ['a date that does not exist', menu('2026-02-30')],
    ['no meals', menu(day(1), { meals: [] })],
    ['a repeated meal type', menu(day(1), { meals: [lunch, lunch] })],
    ['an unknown meal type', menu(day(1), { meals: [{ ...lunch, type: 'snack' }] })],
    ['a meal without dishes', menu(day(1), { meals: [{ ...lunch, dishes: [] }] })],
    ['a dish without a name', menu(day(1), { meals: [{ ...lunch, dishes: [{ name: ' ' }] }] })],
  ])('refuses %s', async (_, body) => {
    expect((await as('manager').post('/api/menu').send(body)).status).toBe(400);
  });

  test('refuses a bad id and a backwards range', async () => {
    const student = as('student');
    expect((await student.get('/api/menu/abc')).status).toBe(400);
    expect((await student.get(`/api/menu?from=${day(1)}&to=${day(0)}`)).status).toBe(400);
  });
});
