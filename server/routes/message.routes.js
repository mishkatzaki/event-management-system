const express = require('express');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const Message = require('../models/Message');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

router.get('/updates', requireAuth, async (req, res) => {
  const events = await Booking.distinct('event', { user: req.user._id });
  const updates = await Message.find({ event: { $in: events }, isUpdate: true })
    .populate('event', 'title')
    .sort({ createdAt: -1 });

  res.json({
    updates: updates.filter(update => update.event).map(update => ({
      eventId: update.event._id,
      eventTitle: update.event.title,
      text: update.text
    }))
  });
});

router.get('/event/:eventId', requireAuth, async (req, res) => {
  const messages = await Message.find({ event: req.params.eventId }).populate('user', 'fullName role').sort({ createdAt: 1 });
  res.json({
    isOwner: !!(await Event.exists({ _id: req.params.eventId, organizer: req.user._id })),
    messages: messages.map(message => ({
      id: message._id,
      author: message.user?.fullName || 'User',
      role: message.user?.role,
      text: message.text,
      isUpdate: message.isUpdate,
      createdAt: message.createdAt
    }))
  });
});

router.post('/', requireAuth, async (req, res) => {
  const { eventId, text, isUpdate } = req.body || {};
  const event = await Event.findById(String(eventId));
  if (!event) return res.status(404).json({ message: 'Event not found' });

  await Message.create({
    event: event._id,
    user: req.user._id,
    text,
    isUpdate: isUpdate === true && event.organizer.equals(req.user._id)
  });
  res.status(201).json({ message: 'Message posted' });
});

module.exports = router;
