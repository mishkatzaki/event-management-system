function requireOrganizer(req, res, next) {
  if (req.user.role !== 'Organizer') {
    return res.status(403).json({ message: 'Organizer access required' });
  }
  next();
}

module.exports = requireOrganizer;
