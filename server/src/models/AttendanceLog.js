const mongoose = require('mongoose');
const { HOSTEL_CAPACITY } = require('../config/constants');
const { dayField, mealTypeField, userRefField } = require('./fields');

const wholeNumber = { validator: Number.isInteger, message: '{PATH} must be a whole number' };

const attendanceLogSchema = new mongoose.Schema(
  {
    date: dayField,
    mealType: mealTypeField,
    expectedCount: { type: Number, required: true, min: 0, validate: wholeNumber },
    actualCount: {
      type: Number,
      required: true,
      min: 0,
      max: HOSTEL_CAPACITY,
      validate: wholeNumber,
    },
    wasteKg: { type: Number, required: true, min: 0 },
    loggedBy: userRefField,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// One log per meal.
attendanceLogSchema.index({ date: 1, mealType: 1 }, { unique: true });

module.exports = mongoose.model('AttendanceLog', attendanceLogSchema);
