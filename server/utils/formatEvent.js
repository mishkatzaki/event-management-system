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

module.exports = formatEvent;
