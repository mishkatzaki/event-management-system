export const CATEGORIES = ['Workshop', 'Meetup', 'Music', 'Conference', 'Sports', 'Art', 'Other'];

export interface TicketType {
  name: string;
  price: number;
  capacity: number;
}

export interface EventInput {
  title: string;
  description: string;
  schedule: string;
  category: string;
  location: string;
  startsAt: string;
  imageUrl: string;
  videoUrl: string;
  ticketTypes: TicketType[];
}

export interface EventItem extends EventInput {
  id: string;
  salesOpen: boolean;
  currency: string;
  organizer: string;
}

export interface EventBooking {
  id: string;
  attendee: string;
  attendeeEmail: string;
  ticketType: string;
  quantity: number;
  total: number;
  createdAt: string;
}

export function hasEnded(event: EventItem): boolean {
  return new Date(event.startsAt).getTime() <= Date.now();
}

export function lowestPrice(event: EventItem): number {
  return Math.min(...event.ticketTypes.map(type => type.price));
}
