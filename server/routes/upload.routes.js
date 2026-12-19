const express = require('express');
const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');
const requireAuth = require('../middleware/requireAuth');
const requireOrganizer = require('../middleware/requireOrganizer');

const router = express.Router();
const folder = path.join(__dirname, '../uploads');
const extensions = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'video/mp4': '.mp4',
  'video/webm': '.webm'
};

fs.mkdirSync(folder, { recursive: true });

router.use(express.static(folder));

router.post('/', requireAuth, requireOrganizer,
  express.raw({ type: Object.keys(extensions), limit: '50mb' }),
  async (req, res) => {
    const type = req.is(Object.keys(extensions));
    if (!type || !req.body?.length) {
      return res.status(400).json({ message: 'Choose a JPG, PNG, WebP, MP4 or WebM file' });
    }

    const name = randomUUID() + extensions[type];
    await fs.promises.writeFile(path.join(folder, name), req.body);
    res.status(201).json({ url: `/api/uploads/${name}` });
  });

module.exports = router;
