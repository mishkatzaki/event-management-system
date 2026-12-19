
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const path = require('path');
const express = require('express');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const helmet = require('helmet');

const connectDB = require('./config/db');

const app = express();

// Secure session cookies need this when the app is hosted behind a proxy.
app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: false
}));

app.use(express.json());

app.use(
  session({
    name: 'connect.sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      collectionName: 'sessions'
    }),
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 24
    }
  })
);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Backend is running' });
});

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/events', require('./routes/event.routes'));
app.use('/api/bookings', require('./routes/booking.routes'));
app.use('/api/reviews', require('./routes/review.routes'));
app.use('/api/campaigns', require('./routes/campaign.routes'));
app.use('/api/messages', require('./routes/message.routes'));
app.use('/api/network', require('./routes/network.routes'));
app.use('/api/uploads', require('./routes/upload.routes'));

app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

const client = path.join(__dirname, '../dist/event-management-system/browser');
app.use(express.static(client));
app.use((req, res) => res.sendFile('index.html', { root: client }));

app.use((error, req, res, next) => {
  if (['ValidationError', 'CastError'].includes(error.name)) {
    return res.status(400).json({ message: 'Invalid details' });
  }
  if (error.status === 413) {
    return res.status(413).json({ message: 'The file is too large (50 MB maximum)' });
  }
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ message: 'Invalid request' });
  }
  console.error(error);
  res.status(500).json({ message: 'Internal server error' });
});

const PORT = process.env.PORT || 3000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
});
