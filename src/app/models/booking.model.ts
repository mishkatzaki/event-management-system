import { EventItem } from './event.model';

export interface TicketOption {
  id: string;
  label: string;
  quantity: number;
  unitPrice: number;
}

export interface BookingInput {
  eventId: string;
  ticketTypeId: string;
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
