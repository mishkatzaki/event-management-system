const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  ticketId: {
    type: String,
    required: true,
    unique: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  ticketTypeId: {
    type: String,
    enum: ['general', 'pair'],
    required: true
  },
  ticketType: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  attendeeEmail: {
    type: String,
    required: true
  },
  total: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'EGP'
  },
  status: {
    type: String,
    enum: ['Confirmed'],
    default: 'Confirmed'
  },
  requestId: {
    type: String,
    required: true
  }
}, { timestamps: true });

bookingSchema.index({ user: 1, requestId: 1 }, { unique: true });

module.exports = mongoose.model('Booking', bookingSchema);
