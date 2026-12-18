const express = require('express');
const User = require('../models/User');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

router.put('/me', requireAuth, async (req, res, next) => {
  try {
    const { fullName, email } = req.body;

    if (!fullName?.trim() || !email?.trim()) {
      return res.status(400).json({
        message: 'Name and email are required'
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

    await req.user.save();

    res.json({
      user: {
        id: req.user._id.toString(),
        fullName: req.user.fullName,
        email: req.user.email,
        role: req.user.role
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Email already in use' });
    }
    next(error);
  }
});

module.exports = router;