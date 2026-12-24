const mongoose = require('mongoose');
const { dayField, mealTypeField, userRefField } = require('./fields');

const rsvpSchema = new mongoose.Schema(
  {
    user: userRefField,
    date: dayField,
    mealType: mealTypeField,
    status: { type: String, enum: ['yes', 'no'], required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// One RSVP per student for each meal.
rsvpSchema.index({ user: 1, date: 1, mealType: 1 }, { unique: true });

module.exports = mongoose.model('RSVP', rsvpSchema);
