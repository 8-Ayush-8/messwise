const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { HttpError } = require('../middleware/errorHandler');
const { signToken } = require('../utils/jwt');

const SALT_ROUNDS = 10;

// Compared against when the email is unknown, so that both kinds of failed
// login take about the same time.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', SALT_ROUNDS);

// Only name, email and password are accepted. The role is always "student".
async function register({ name, email, password }) {
  if (await User.exists({ email })) {
    throw new HttpError(400, 'Email is already registered');
  }

  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, SALT_ROUNDS),
    role: 'student',
  });

  return user.toJSON(); // toJSON removes the password
}

async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  const matches = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

  // The same message for both cases, so nobody can find out which emails exist.
  if (!user || !matches) {
    throw new HttpError(401, 'Wrong email or password');
  }

  return { token: signToken(user), user: user.toJSON() };
}

async function getUser(id) {
  const user = await User.findById(id);
  if (!user) {
    throw new HttpError(401, 'This account no longer exists');
  }
  return user.toJSON();
}

module.exports = { register, login, getUser };
