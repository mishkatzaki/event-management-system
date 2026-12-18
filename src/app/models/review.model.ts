export interface Review {
  id: string;
  eventId: string;
  bookingId: string;
  attendeeEmail: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewInput {
  eventId: string;
  bookingId: string;
  rating: number;
  comment: string;
}