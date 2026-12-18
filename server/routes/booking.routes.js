const express = require('express');
const mongoose = require('mongoose');
const { randomUUID } = require('crypto');

const Booking = require('../models/Booking');
const Event = require('../models/Event');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

function formatEvent(event) {
  const date = new Date(event.startsAt);

  return {
    id: event._id.toString(),
    title: event.title,
    description: event.description,
    category: event.category,
    location: event.location,
    date: date.toISOString().slice(0, 10),
    startTime: date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit'
    }),
    startsAt: date,
    price: event.price,
    currency: event.currency,
    organizer: event.organizer?.fullName || 'Eventline'
  };
}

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

async function findExistingBooking(userId, requestId) {
  const booking = await Booking.findOne({
    user: userId,
    requestId
  }).populate({
    path: 'event',
    populate: { path: 'organizer', select: 'fullName' }
  });

  return booking;
}

// Create booking
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { eventId, ticketTypeId } = req.body || {};
    const requestId = req.get('Idempotency-Key') || req.body?.requestId;

    if (!mongoose.isValidObjectId(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID' });
    }

    if (!['general', 'pair'].includes(ticketTypeId)) {
      return res.status(400).json({ message: 'Invalid ticket type' });
    }

    if (
      typeof requestId !== 'string' ||
      requestId.trim().length === 0 ||
      requestId.length > 200
    ) {
      return res.status(400).json({ message: 'A valid request ID is required' });
    }

    // Return the original booking if this request was already processed.
    const existing = await findExistingBooking(req.user._id, requestId);

    if (existing) {
      return res.json({ booking: formatBooking(existing) });
    }

    const event = await Event.findById(eventId)
      .populate('organizer', 'fullName');

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const quantity = ticketTypeId === 'pair' ? 2 : 1;
    const unitPrice = Number(event.price || 0);
    const total = unitPrice * quantity;

    const booking = await Booking.create({
      ticketId: `TKT-${randomUUID()}`,
      user: req.user._id,
      event: event._id,
      ticketTypeId,
      ticketType: ticketTypeId === 'pair'
        ? 'Pair admission - 2 tickets'
        : 'General admission - 1 ticket',
      quantity,
      attendeeEmail: req.user.email,
      total,
      currency: event.currency || 'EGP',
      status: 'Confirmed',
      requestId: requestId.trim()
    });

    const populated = await Booking.findById(booking._id).populate({
      path: 'event',
      populate: { path: 'organizer', select: 'fullName' }
    });

    return res.status(201).json({
      booking: formatBooking(populated)
    });
  } catch (error) {
    // Handle two identical requests arriving at nearly the same time.
    if (error.code === 11000) {
      try {
        const existing = await findExistingBooking(
          req.user._id,
          req.get('Idempotency-Key') || req.body?.requestId
        );

        if (existing) {
          return res.json({ booking: formatBooking(existing) });
        }
      } catch (lookupError) {
        return next(lookupError);
      }
    }

    next(error);
  }
});

// List current user's bookings
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate({
        path: 'event',
        populate: { path: 'organizer', select: 'fullName' }
      })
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

// Get one booking, only if it belongs to the current user
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      user: req.user._id
    }).populate({
      path: 'event',
      populate: { path: 'organizer', select: 'fullName' }
    });

    if (!booking || !booking.event) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    res.json({ booking: formatBooking(booking) });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
