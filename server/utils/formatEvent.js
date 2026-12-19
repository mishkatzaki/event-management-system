function formatEvent(event) {
  return {
    id: event._id.toString(),
    title: event.title,
    description: event.description,
    schedule: event.schedule,
    category: event.category,
    location: event.location,
    startsAt: event.startsAt,
    imageUrl: event.imageUrl,
    videoUrl: event.videoUrl,
    ticketTypes: event.ticketTypes,
    salesOpen: event.salesOpen,
    currency: event.currency,
    organizer: event.organizer?.fullName || 'Eventline'
  };
}

module.exports = formatEvent;
