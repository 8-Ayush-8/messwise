const mongoose = require('mongoose');

const ROLES = ['student', 'manager'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false means queries leave the password out unless asked for.
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'student', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// A second safety net: the password never appears when a user is sent as JSON.
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
