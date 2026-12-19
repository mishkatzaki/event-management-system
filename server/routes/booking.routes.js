const express = require('express');
const mongoose = require('mongoose');
const { randomUUID } = require('crypto');

const Booking = require('../models/Booking');
const Event = require('../models/Event');
const requireAuth = require('../middleware/requireAuth');
const formatEvent = require('../utils/formatEvent');

const router = express.Router();

function formatBooking(booking) {
  return {
    id: booking._id.toString(),
    ticketId: booking.ticketId,
    event: formatEvent(booking.event),
    ticketType: booking.ticketType,
    quantity: booking.quantity,
    attendeeEmail: booking.attendeeEmail,
    total: booking.total,
    currency: booking.currency,
    status: booking.status,
    createdAt: booking.createdAt
  };
}

const eventWithOrganizer = {
  path: 'event',
  populate: { path: 'organizer', select: 'fullName' }
};

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { eventId, ticketTypeId, attendeeEmail, requestId } = req.body || {};

    if (!mongoose.isValidObjectId(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID' });
    }

    if (!['general', 'pair'].includes(ticketTypeId)) {
      return res.status(400).json({ message: 'Invalid ticket type' });
    }

    if (typeof attendeeEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(attendeeEmail.trim())) {
      return res.status(400).json({ message: 'A valid attendee email is required' });
    }

    if (
      typeof requestId !== 'string' ||
      requestId.trim().length === 0 ||
      requestId.length > 200
    ) {
      return res.status(400).json({ message: 'A valid request ID is required' });
    }

    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    if (event.startsAt <= new Date()) {
      return res.status(400).json({ message: 'This event has ended. Registration is closed.' });
    }

    const quantity = ticketTypeId === 'pair' ? 2 : 1;

    const booking = await Booking.create({
      ticketId: `TKT-${randomUUID()}`,
      user: req.user._id,
      event: event._id,
      ticketTypeId,
      ticketType: ticketTypeId === 'pair'
        ? 'Pair admission'
        : 'General admission',
      quantity,
      attendeeEmail: attendeeEmail.trim(),
      total: event.price * quantity,
      currency: event.currency,
      requestId
    });

    await booking.populate(eventWithOrganizer);
    res.status(201).json({ booking: formatBooking(booking) });
  } catch (error) {
    if (error.code !== 11000) return next(error);

    const existing = await Booking.findOne({ user: req.user._id, requestId: req.body.requestId })
      .populate(eventWithOrganizer);
    res.json({ booking: formatBooking(existing) });
  }
});

router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate(eventWithOrganizer)
      .sort({ createdAt: -1 });

    res.json({
      bookings: bookings
        .filter(booking => booking.event)
        .map(formatBooking)
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      user: req.user._id
    }).populate(eventWithOrganizer);

    if (!booking || !booking.event) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    res.json({ booking: formatBooking(booking) });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
