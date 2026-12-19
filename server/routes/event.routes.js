const express = require('express');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const Campaign = require('../models/Campaign');
const Message = require('../models/Message');
const Review = require('../models/Review');
const requireAuth = require('../middleware/requireAuth');
const requireOrganizer = require('../middleware/requireOrganizer');
const formatEvent = require('../utils/formatEvent');

const router = express.Router();
const organizerOnly = [requireAuth, requireOrganizer];

function eventInput(body = {}) {
  const { title, description, schedule, category, location, startsAt, imageUrl, videoUrl, ticketTypes } = body;
  return { title, description, schedule, category, location, startsAt, imageUrl, videoUrl, ticketTypes };
}

async function findOwnEvent(req, res, next) {
  req.event = await Event.findOne({ _id: req.params.id, organizer: req.user._id });
  if (!req.event) return res.status(404).json({ message: 'Event not found' });
  next();
}

router.get('/', async (req, res) => {
  const events = await Event.find().populate('organizer', 'fullName').sort({ startsAt: 1 });
  res.json({ events: events.map(formatEvent) });
});

router.get('/mine', organizerOnly, async (req, res) => {
  const events = await Event.find({ organizer: req.user._id }).sort({ createdAt: -1 });
  res.json({ events: events.map(formatEvent) });
});

router.get('/:id', async (req, res) => {
  const event = await Event.findById(req.params.id).populate('organizer', 'fullName');
  if (!event) return res.status(404).json({ message: 'Event not found' });
  res.json({ event: formatEvent(event) });
});

router.get('/:id/bookings', organizerOnly, findOwnEvent, async (req, res) => {
  const bookings = await Booking.find({ event: req.event._id }).populate('user', 'fullName').sort({ createdAt: -1 });
  res.json({
    bookings: bookings.map(booking => ({
      id: booking._id,
      attendee: booking.user?.fullName || 'Attendee',
      attendeeEmail: booking.attendeeEmail,
      ticketType: booking.ticketType,
      quantity: booking.quantity,
      total: booking.total,
      createdAt: booking.createdAt
    }))
  });
});

router.post('/', organizerOnly, async (req, res) => {
  if (new Date(req.body?.startsAt) <= new Date()) {
    return res.status(400).json({ message: 'Choose a start date in the future' });
  }

  const event = await Event.create({ ...eventInput(req.body), organizer: req.user._id });
  res.status(201).json({ event: formatEvent(event) });
});

router.put('/:id', organizerOnly, findOwnEvent, async (req, res) => {
  req.event.set(eventInput(req.body));

  const sold = {};
  for (const booking of await Booking.find({ event: req.event._id })) {
    sold[booking.ticketType] = (sold[booking.ticketType] || 0) + booking.quantity;
  }
  const keepsSoldTickets = Object.entries(sold).every(([name, quantity]) =>
    req.event.ticketTypes.some(type => type.name === name && type.capacity >= quantity)
  );
  if (!keepsSoldTickets) {
    return res.status(400).json({ message: 'Ticket types with bookings cannot be renamed, removed or set below the number sold' });
  }

  await req.event.save();
  res.json({ event: formatEvent(req.event) });
});

router.put('/:id/sales', organizerOnly, findOwnEvent, async (req, res) => {
  req.event.salesOpen = req.body?.salesOpen === true;
  await req.event.save();
  res.json({ event: formatEvent(req.event) });
});

router.delete('/:id', organizerOnly, findOwnEvent, async (req, res) => {
  await req.event.deleteOne();
  for (const model of [Booking, Campaign, Message, Review]) {
    await model.deleteMany({ event: req.event._id });
  }
  res.status(204).end();
});

module.exports = router;
