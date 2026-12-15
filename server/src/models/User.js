const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [50, 'Name cannot be more than 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
    },
    // Hour of the day (0-23, in the user's timezone) when alerts are sent
    sendHour: {
      type: Number,
      min: 0,
      max: 23,
      default: 9,
    },
    emailNotifications: {
      type: Boolean,
      default: true,
    },

    // Email verification
    emailVerified: {
      type: Boolean,
      default: false,
    },
    // Only a hash of the token is stored, never the token itself
    verificationTokenHash: { type: String, select: false },
    verificationExpires: { type: Date, select: false },

    // Password reset (same idea: only a hash is stored)
    resetTokenHash: { type: String, select: false },
    resetExpires: { type: Date, select: false },

    // Raising this number logs out every device (it is stored inside each login token)
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Hash the password before saving to the database
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// Check if an entered password matches the stored hash
userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);