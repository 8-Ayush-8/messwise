// Builds the demo data. The caller connects to the database first.
const bcrypt = require('bcryptjs');
const AttendanceLog = require('../models/AttendanceLog');
const { MEAL_TYPES } = require('../models/fields');
const Menu = require('../models/Menu');
const Rating = require('../models/Rating');
const RSVP = require('../models/RSVP');
const User = require('../models/User');
const { todayInKolkata, addDays } = require('../utils/date');

const RANDOM_SEED = 20260101;
const PAST_DAYS = 90;
const UPCOMING_DAYS = 7; // today and the six days after it
const STUDENT_COUNT = 60; // sample students only; registration is not limited
// Share of students who RSVP, for past and upcoming meals alike.
const ANSWER_RATE = 0.9;
// For sample accounts only. It is public, so on a public server give the manager
// a private password with MANAGER_PASSWORD.
const DEMO_PASSWORD = 'MessWise123';
const MANAGER_EMAIL = 'manager@messwise.test';
const studentEmail = (n) => `student${String(n).padStart(2, '0')}@messwise.test`;

// The private manager password, or the demo one if none is given. A password
// that cannot be used is an error: falling back would leave the public one.
function managerPasswordOr(managerPassword) {
  if (!managerPassword) return DEMO_PASSWORD;
  // bcrypt ignores everything after 72 bytes.
  if (managerPassword.length < 12 || Buffer.byteLength(managerPassword) > 72) {
    throw new Error('MANAGER_PASSWORD must be at least 12 characters and at most 72 bytes');
  }
  return managerPassword;
}

// The login details to print after seeding. The private password is never shown.
function loginSummary(hasManagerPassword) {
  return [
    `Manager: ${MANAGER_EMAIL}`,
    `Students: ${studentEmail(1)} to ${studentEmail(STUDENT_COUNT)}`,
    ...(hasManagerPassword
      ? [`Student password: ${DEMO_PASSWORD}`, 'Manager password: from MANAGER_PASSWORD']
      : [`Password for all: ${DEMO_PASSWORD}`]),
  ];
}

const DISHES = {
  breakfast: ['Poha', 'Upma', 'Idli Sambar', 'Aloo Paratha', 'Bread Butter', 'Boiled Eggs', 'Tea', 'Banana'],
  lunch: ['Dal Tadka', 'Jeera Rice', 'Roti', 'Rajma', 'Chole', 'Mixed Veg', 'Curd', 'Salad'],
  dinner: ['Paneer Butter Masala', 'Veg Pulao', 'Roti', 'Dal Fry', 'Aloo Gobi', 'Khichdi', 'Kheer', 'Egg Curry'],
};
const COMMENTS = ['Tasty', 'Good today', 'Too spicy', 'Could be warmer', 'Loved it', 'Average'];

// Share of students who usually eat each meal.
const BASE_TURNOUT = { breakfast: 0.65, lunch: 0.8, dinner: 0.75 };

// A small random generator (mulberry32). The same seed gives the same numbers.
function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Weekday patterns (0 = Sunday, 6 = Saturday).
function turnout(weekday, mealType) {
  let share = BASE_TURNOUT[mealType];
  const weekend = weekday === 0 || weekday === 6;
  if (mealType === 'breakfast' && weekend) share -= 0.2;
  if (mealType === 'lunch' && weekday === 0) share += 0.12;
  if (mealType === 'dinner' && weekday === 5) share -= 0.2;
  if (mealType === 'dinner' && weekday === 6) share -= 0.1;
  if (mealType === 'dinner' && weekday === 3) share += 0.1;
  return share;
}

function pickDishes(random, mealType) {
  const pool = [...DISHES[mealType]];
  return [0, 1, 2].map(() => ({ name: pool.splice(Math.floor(random() * pool.length), 1)[0] }));
}

// Makes all documents except users. Nothing here touches the database.
function buildData({ today, managerId, studentIds }) {
  const random = createRandom(RANDOM_SEED);
  const between = (min, max) => min + random() * (max - min);
  const menus = [];
  const rsvps = [];
  const ratings = [];
  const logs = [];

  for (let offset = -PAST_DAYS; offset < UPCOMING_DAYS; offset += 1) {
    const date = addDays(today, offset);
    const isPast = offset < 0;

    menus.push({
      date,
      createdBy: managerId,
      meals: MEAL_TYPES.map((type) => ({ type, dishes: pickDishes(random, type) })),
    });

    for (const mealType of MEAL_TYPES) {
      const share = turnout(date.getUTCDay(), mealType) + between(-0.07, 0.07);
      let yesCount = 0;
      let silentCount = 0;

      for (const user of studentIds) {
        if (random() >= ANSWER_RATE) {
          silentCount += 1;
          continue;
        }
        const status = random() < share ? 'yes' : 'no';
        rsvps.push({ user, date, mealType, status });
        if (status !== 'yes') continue;
        yesCount += 1;

        if (isPast && random() < 0.25) {
          const score = Math.min(5, Math.max(1, Math.round(between(2, 5.4))));
          const rating = { user, date, mealType, score };
          if (random() < 0.3) rating.comment = COMMENTS[Math.floor(random() * COMMENTS.length)];
          ratings.push(rating);
        }
      }

      if (!isPast) continue;

      // Some who said nothing turn up, and some who said yes do not.
      const walkIns = Math.round(silentCount * share * between(0.5, 1));
      const noShows = Math.round(yesCount * between(0, 0.15));
      const noise = Math.round(between(-2, 2));
      const actualCount = Math.min(
        STUDENT_COUNT,
        Math.max(0, yesCount + walkIns - noShows + noise)
      );
      const uneaten = Math.max(0, yesCount - actualCount);
      const wasteKg = Math.round((between(1, 4) + uneaten * 0.4) * 10) / 10;

      logs.push({
        date,
        mealType,
        expectedCount: yesCount,
        actualCount,
        wasteKg,
        loggedBy: managerId,
      });
    }
  }

  return { menus, rsvps, ratings, logs };
}

const MODELS = [User, Menu, RSVP, Rating, AttendanceLog];

// Refuses to touch a database that has data, unless reset is true.
async function seedDatabase({ now = new Date(), reset = false, managerPassword } = {}) {
  // Checked first, so that a bad value deletes and writes nothing.
  const forManager = managerPasswordOr(managerPassword);

  if (reset) {
    await Promise.all(MODELS.map((model) => model.deleteMany({})));
  } else {
    const found = await Promise.all(MODELS.map((model) => model.exists({})));
    if (found.some(Boolean)) {
      throw new Error('The database already has data. Use --reset to delete it and seed again.');
    }
  }
  await Promise.all(MODELS.map((model) => model.init())); // unique indexes

  const password = await bcrypt.hash(DEMO_PASSWORD, 10);
  const users = await User.insertMany([
    {
      name: 'Mess Manager',
      email: MANAGER_EMAIL,
      password: await bcrypt.hash(forManager, 10),
      role: 'manager',
    },
    ...Array.from({ length: STUDENT_COUNT }, (_, i) => ({
      name: `Student ${i + 1}`,
      email: studentEmail(i + 1),
      password,
      role: 'student',
    })),
  ]);
  const [manager, ...students] = users;

  const { menus, rsvps, ratings, logs } = buildData({
    today: todayInKolkata(now),
    managerId: manager._id,
    studentIds: students.map((s) => s._id),
  });

  await Menu.insertMany(menus);
  await RSVP.insertMany(rsvps);
  await Rating.insertMany(ratings);
  await AttendanceLog.insertMany(logs);

  return {
    users: users.length,
    menus: menus.length,
    rsvps: rsvps.length,
    ratings: ratings.length,
    attendanceLogs: logs.length,
  };
}

module.exports = {
  seedDatabase,
  loginSummary,
  STUDENT_COUNT,
  DEMO_PASSWORD,
  MANAGER_EMAIL,
  studentEmail,
};
