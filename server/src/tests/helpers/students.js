const mongoose = require('mongoose');
const User = require('../../models/User');

// Puts this many students straight into the test database.
const addStudents = (count) =>
  User.insertMany(
    Array.from({ length: count }, () => ({
      name: 'Test Student',
      email: `${new mongoose.Types.ObjectId()}@example.com`,
      password: 'not-a-real-hash',
    }))
  );

module.exports = { addStudents };
