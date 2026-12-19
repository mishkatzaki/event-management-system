export interface Review {
  id: string;
  eventId: string;
  bookingId: string;
  rating: number;
  comment: string;
  suggestions: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewInput {
  eventId: string;
  bookingId: string;
  rating: number;
  comment: string;
  suggestions: string;
}

export function averageRating(reviews: Review[]): number {
  if (!reviews.length) return 0;
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  return Number((total / reviews.length).toFixed(1));
}
