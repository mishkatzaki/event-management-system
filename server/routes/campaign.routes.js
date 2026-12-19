const express = require('express');
const Booking = require('../models/Booking');
const Campaign = require('../models/Campaign');
const Event = require('../models/Event');
const User = require('../models/User');
const requireAuth = require('../middleware/requireAuth');
const requireOrganizer = require('../middleware/requireOrganizer');
const sendEmail = require('../utils/sendEmail');

const router = express.Router();

router.post('/', requireAuth, requireOrganizer, async (req, res) => {
  const { eventId, subject, message } = req.body || {};
  const event = await Event.findOne({ _id: String(eventId), organizer: req.user._id });
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const users = await User.find({ interests: event.category, _id: { $ne: req.user._id } });
  const campaign = await Campaign.create({ event: event._id, subject, message, recipients: users.map(user => user._id) });

  const link = `${process.env.APP_URL || 'http://localhost:4200'}/events/${event._id}?campaign=${campaign._id}`;
  const results = await Promise.all(users.map(user =>
    sendEmail(user.email, campaign.subject, `${campaign.message}\n\n${link}`)
  ));

  res.status(201).json({ recipients: users.length, emailed: results.filter(Boolean).length });
});

router.get('/event/:eventId', requireAuth, async (req, res) => {
  const event = await Event.findOne({ _id: req.params.eventId, organizer: req.user._id });
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const campaigns = await Campaign.find({ event: event._id }).sort({ createdAt: -1 });
  res.json({
    campaigns: await Promise.all(campaigns.map(async campaign => ({
      id: campaign._id,
      subject: campaign.subject,
      createdAt: campaign.createdAt,
      recipients: campaign.recipients.length,
      clicks: campaign.clicks,
      bookings: await Booking.countDocuments({
        event: event._id,
        user: { $in: campaign.recipients },
        createdAt: { $gte: campaign.createdAt }
      })
    })))
  });
});

router.get('/mine', requireAuth, async (req, res) => {
  const campaigns = await Campaign.find({ recipients: req.user._id }).populate('event').sort({ createdAt: -1 });
  res.json({
    campaigns: campaigns
      .filter(campaign => campaign.event && campaign.event.startsAt > new Date())
      .map(campaign => ({
        id: campaign._id,
        eventId: campaign.event._id,
        subject: campaign.subject,
        message: campaign.message
      }))
  });
});

router.post('/:id/click', async (req, res) => {
  await Campaign.updateOne({ _id: req.params.id }, { $inc: { clicks: 1 } });
  res.status(204).end();
});

module.exports = router;
