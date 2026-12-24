// Sends requests to the app as a student, a manager or a visitor.
process.env.JWT_SECRET = 'test-only-secret'; // server/.env is not used

const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../../app');
const { signToken } = require('../../utils/jwt');
const { todayInKolkata, addDays, formatDay } = require('../../utils/date');

// Returns { get, post, put, delete } that send this user's token.
function as(role, id = new mongoose.Types.ObjectId()) {
  const token = role && signToken({ id, role });
  const send = (method) => (url) => {
    const req = request(app)[method](url);
    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  };
  return { id, get: send('get'), post: send('post'), put: send('put'), delete: send('delete') };
}

// "YYYY-MM-DD", this many days from today in India.
const day = (offset = 0) => formatDay(addDays(todayInKolkata(), offset));

module.exports = { as, day };
