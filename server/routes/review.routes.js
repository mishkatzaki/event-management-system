const express = require('express');
const mongoose = require('mongoose');

const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

function formatReview(review) {
  return {
    id: review._id.toString(),
    eventId: review.event.toString(),
    bookingId: review.booking.toString(),
    rating: review.rating,
    comment: review.comment,
    suggestions: review.suggestions,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt
  };
}

function validReview(rating, comment) {
  return (
    Number.isInteger(rating) &&
    rating >= 1 &&
    rating <= 5 &&
    typeof comment === 'string' &&
    comment.trim().length > 0 &&
    comment.trim().length <= 2000
  );
}

function eventHasEnded(event) {
  return new Date(event.startsAt).getTime() <= Date.now();
}

router.get('/event/:eventId', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.eventId)) {
      return res.status(400).json({ message: 'Invalid event ID' });
    }

    const reviews = await Review.find({ event: req.params.eventId })
      .sort({ createdAt: -1 });

    res.json({ reviews: reviews.map(formatReview) });
  } catch (error) {
    next(error);
  }
});

router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const reviews = await Review.find({ user: req.user._id })
      .sort({ createdAt: -1 });

    res.json({ reviews: reviews.map(formatReview) });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { eventId, bookingId, rating, comment, suggestions } = req.body || {};

    if (
      !mongoose.isValidObjectId(eventId) ||
      !mongoose.isValidObjectId(bookingId)
    ) {
      return res.status(400).json({ message: 'Invalid event or booking ID' });
    }

    if (!validReview(rating, comment)) {
      return res.status(400).json({
        message: 'Rating must be 1-5 and comment must not be empty'
      });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      user: req.user._id,
      event: eventId,
      status: 'Confirmed'
    });

    if (!booking) {
      return res.status(403).json({
        message: 'A confirmed booking for this event is required'
      });
    }

    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    if (!eventHasEnded(event)) {
      return res.status(400).json({
        message: 'You can review this event after it has ended'
      });
    }

    const review = await Review.create({
      event: event._id,
      booking: booking._id,
      user: req.user._id,
      rating,
      comment: comment.trim(),
      suggestions
    });

    res.status(201).json({ review: formatReview(review) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'You have already reviewed this booking'
      });
    }

    next(error);
  }
});

router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Review not found' });
    }

    const { rating, comment, suggestions } = req.body || {};

    if (!validReview(rating, comment)) {
      return res.status(400).json({
        message: 'Rating must be 1-5 and comment must not be empty'
      });
    }

    const review = await Review.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    review.rating = rating;
    review.comment = comment.trim();
    review.suggestions = suggestions;

    await review.save();

    res.json({ review: formatReview(review) });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Review not found' });
    }

    const review = await Review.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
