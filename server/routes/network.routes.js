const express = require('express');
const Booking = require('../models/Booking');
const Connection = require('../models/Connection');
const Event = require('../models/Event');
const User = require('../models/User');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();
router.use(requireAuth);

async function findPeople(me) {
  const booked = await Booking.distinct('event', { user: me });
  const organized = await Event.distinct('_id', { organizer: me });
  const attendees = await Booking.distinct('user', { event: { $in: [...booked, ...organized] } });
  const organizers = await Event.distinct('organizer', { _id: { $in: booked } });
  const connections = await Connection.find({ $or: [{ from: me }, { to: me }] });
  const connected = connections.flatMap(connection => [connection.from, connection.to]);
  const users = await User.find({ _id: { $in: [...attendees, ...organizers, ...connected], $ne: me } }).sort({ fullName: 1 });

  return users.map(user => {
    const connection = connections.find(item => item.from.equals(user._id) || item.to.equals(user._id));
    let status = 'none';
    if (connection) status = connection.accepted ? 'connected' : connection.from.equals(me) ? 'sent' : 'received';

    return {
      id: user._id.toString(),
      fullName: user.fullName,
      role: user.role,
      bio: user.bio,
      status,
      email: status === 'connected' ? user.email : ''
    };
  });
}

router.get('/', async (req, res) => {
  res.json({ people: await findPeople(req.user._id) });
});

router.post('/:userId', async (req, res) => {
  const person = (await findPeople(req.user._id)).find(item => item.id === req.params.userId);
  if (!person) return res.status(404).json({ message: 'Person not found' });

  if (person.status === 'none') {
    await Connection.updateOne({ from: req.user._id, to: person.id }, {}, { upsert: true });
  }
  if (person.status === 'received') await Connection.updateOne({ from: person.id, to: req.user._id }, { accepted: true });

  res.json({ people: await findPeople(req.user._id) });
});

router.delete('/:userId', async (req, res) => {
  await Connection.deleteMany({
    $or: [
      { from: req.user._id, to: req.params.userId },
      { from: req.params.userId, to: req.user._id }
    ]
  });
  res.json({ people: await findPeople(req.user._id) });
});

module.exports = router;
