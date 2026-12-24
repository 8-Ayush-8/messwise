const User = require('../models/User');

// The hostel's size: how many students are registered right now.
const countStudents = () => User.countDocuments({ role: 'student' });

module.exports = { countStudents };
