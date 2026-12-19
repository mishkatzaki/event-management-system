const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const requireAuth = require('../middleware/requireAuth');
const isEmail = require('../utils/isEmail');
const safeUser = require('../utils/safeUser');

const router = express.Router();

router.put('/me', requireAuth, async (req, res, next) => {
  try {
    const { fullName, email, bio, interests } = req.body || {};

    if (typeof fullName !== 'string' || !fullName.trim() || !isEmail(email)) {
      return res.status(400).json({
        message: 'A name and a valid email are required'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.user._id }
    });

    if (existingUser) {
      return res.status(409).json({ message: 'Email already in use' });
    }

    req.user.fullName = fullName.trim();
    req.user.email = normalizedEmail;
    req.user.bio = bio;
    req.user.interests = interests;

    await req.user.save();

    res.json({ user: safeUser(req.user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Email already in use' });
    }
    next(error);
  }
});

router.put('/me/password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};

  if (typeof newPassword !== 'string' || newPassword.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }

  if (!(await bcrypt.compare(String(currentPassword), req.user.passwordHash))) {
    return res.status(400).json({ message: 'Current password is incorrect' });
  }

  req.user.passwordHash = await bcrypt.hash(newPassword, 12);
  await req.user.save();
  res.json({ message: 'Password changed' });
});

module.exports = router;