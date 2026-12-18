const express = require('express');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

function requireOrganizer(req, res, next) {
  if (req.user.role !== 'Organizer') {
    return res.status(403).json({ message: 'Organizer access required' });
  }
  next();
}

function validEvent(body) {
  const { title, description, category, location, startsAt } = body || {};

  return (
    typeof title === 'string' && title.trim().length > 0 && title.trim().length <= 120 &&
    typeof description === 'string' && description.trim().length > 0 && description.trim().length <= 2000 &&
    typeof category === 'string' && category.trim().length > 0 && category.trim().length <= 80 &&
    typeof location === 'string' && location.trim().length > 0 && location.trim().length <= 160 &&
    typeof startsAt === 'string' &&
    !Number.isNaN(Date.parse(startsAt))
  );
}

function validPrice(price) {
  return typeof price === 'number' &&
    Number.isFinite(price) &&
    price >= 50 &&
    price <= 5000;
}

function formatEvent(event) {
  return {
    id: event._id.toString(),
    title: event.title,
    description: event.description,
    category: event.category,
    location: event.location,
    startsAt: event.startsAt,
    price: event.price,
    currency: event.currency,
    organizer: event.organizer?.fullName || 'Eventline'
  };
}

// Public: list all events
router.get('/', async (req, res, next) => {
  try {
    const events = await Event.find()
      .populate('organizer', 'fullName')
      .sort({ startsAt: 1 });

    res.json({ events: events.map(formatEvent) });
  } catch (error) {
    next(error);
  }
});

// Organizer: list own events
router.get('/mine', requireAuth, requireOrganizer, async (req, res, next) => {
  try {
    const events = await Event.find({ organizer: req.user._id })
      .sort({ createdAt: -1 });

    res.json({ events: events.map(formatEvent) });
  } catch (error) {
    next(error);
  }
});

// Public: get one event
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const event = await Event.findById(req.params.id)
      .populate('organizer', 'fullName');

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    res.json({ event: formatEvent(event) });
  } catch (error) {
    next(error);
  }
});

// Organizer: create event
router.post('/', requireAuth, requireOrganizer, async (req, res, next) => {
  try {
    if (!validEvent(req.body)) {
      return res.status(400).json({ message: 'Invalid event details' });
    }

    const price = req.body.price === undefined ? 150 : req.body.price;

    if (!validPrice(price)) {
      return res.status(400).json({
        message: 'Price must be between 50 and 5000 EGP'
      });
    }

    const event = await Event.create({
      title: req.body.title.trim(),
      description: req.body.description.trim(),
      category: req.body.category.trim(),
      location: req.body.location.trim(),
      startsAt: new Date(req.body.startsAt),
      organizer: req.user._id,
      price,
      currency: 'EGP'
    });

    res.status(201).json({ event: formatEvent(event) });
  } catch (error) {
    next(error);
  }
});

// Organizer: update own event
router.put('/:id', requireAuth, requireOrganizer, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Event not found' });
    }

    if (!validEvent(req.body)) {
      return res.status(400).json({ message: 'Invalid event details' });
    }

    if (req.body.price !== undefined && !validPrice(req.body.price)) {
      return res.status(400).json({
        message: 'Price must be between 50 and 5000 EGP'
      });
    }

    const event = await Event.findOne({
      _id: req.params.id,
      organizer: req.user._id
    });

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    event.title = req.body.title.trim();
    event.description = req.body.description.trim();
    event.category = req.body.category.trim();
    event.location = req.body.location.trim();
    event.startsAt = new Date(req.body.startsAt);

    if (req.body.price !== undefined) {
      event.price = req.body.price;
    }

    await event.save();

    res.json({ event: formatEvent(event) });
  } catch (error) {
    next(error);
  }
});

// Organizer: delete own event
router.delete('/:id', requireAuth, requireOrganizer, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const event = await Event.findOneAndDelete({
      _id: req.params.id,
      organizer: req.user._id
    });

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
