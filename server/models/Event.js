const mongoose = require('mongoose');

const ticketTypeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  price: { type: Number, required: true, min: 50, max: 5000 },
  capacity: { type: Number, required: true, min: 1, max: 100000, validate: Number.isInteger }
}, { _id: false });

const uploadPath = /^(\/api\/uploads\/[\w.-]+)?$/;

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, trim: true, maxlength: 2000 },
  schedule: { type: String, trim: true, maxlength: 2000, default: '' },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  location: { type: String, required: true, trim: true, maxlength: 160 },
  startsAt: { type: Date, required: true },
  imageUrl: { type: String, default: '', match: uploadPath },
  videoUrl: { type: String, default: '', match: uploadPath },
  ticketTypes: {
    type: [ticketTypeSchema],
    default: [{ name: 'General admission', price: 150, capacity: 100 }],
    validate: types => types.length > 0 && new Set(types.map(type => type.name)).size === types.length
  },
  salesOpen: { type: Boolean, default: true },
  currency: { type: String, default: 'EGP' },
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Event', eventSchema);
