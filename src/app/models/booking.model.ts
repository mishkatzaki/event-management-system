import { EventItem } from './event.model';

export interface BookingInput {
  eventId: string;
  ticketType: string;
  quantity: number;
  attendeeEmail: string;
  requestId: string;
}

export interface Booking {
  id: string;
  ticketId: string;
  event: EventItem;
  ticketType: string;
  quantity: number;
  attendeeEmail: string;
  total: number;
  currency: string;
  status: 'Confirmed';
  createdAt: string;
}
