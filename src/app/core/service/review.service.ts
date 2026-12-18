import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, defer, map, of, throwError } from 'rxjs';

import { Review, ReviewInput } from '../../models/review.model';
import { BookingService } from './booking.service';
import { Booking } from '../../models/booking.model';

@Injectable({ providedIn: 'root' })
export class ReviewService {

  private readonly http = inject(HttpClient);
  private readonly bookings = inject(BookingService);

  private readonly url = 'http://localhost:3000/api/reviews';
  private readonly demoKey = 'eventline.demo.reviews.v1';

  // Display reviews for an event
  getEventReviews(eventId: string, demo: boolean): Observable<Review[]> {
    return demo
      ? defer(() => of(
          this.readDemo().filter(review => review.eventId === eventId)
        ))
      : this.http.get<{ reviews: Review[] }>(
          `${this.url}/event/${encodeURIComponent(eventId)}`
        ).pipe(map(response => response.reviews));
  }

  // Display reviews written by the attendee
  getMyReviews(demo: boolean): Observable<Review[]> {
    if (!demo) {
      return this.http.get<{ reviews: Review[] }>(
        `${this.url}/mine`,
        { withCredentials: true }
      ).pipe(map(response => response.reviews));
    }

    return this.bookings.listMine(true).pipe(
      map(bookings => {
        const bookingIds = new Set(bookings.map(b => b.id));

        return this.readDemo().filter(
          review => bookingIds.has(review.bookingId)
        );
      })
    );
  }

  // Check whether the event has finished
  private hasEventEnded(booking: Booking): boolean {
    const eventDate = new Date(
      `${booking.event.date} ${booking.event.startTime}`
    );

    return !Number.isNaN(eventDate.getTime()) &&
      eventDate.getTime() < Date.now();
  }

  // Create a review
  create(input: ReviewInput, demo: boolean): Observable<Review> {

    if (!Number.isInteger(input.rating) ||
        input.rating < 1 || input.rating > 5 ||
        !input.comment.trim()) {
      return throwError(() => new Error('Enter a valid rating and review.'));
    }

    if (!demo) {
      return this.http.post<{ review: Review }>(
        this.url,
        input,
        { withCredentials: true }
      ).pipe(map(response => response.review));
    }

    return this.bookings.listMine(true).pipe(
      map(bookings => {

        const booking = bookings.find(
          b => b.id === input.bookingId &&
               b.event.id === input.eventId &&
               b.status === 'Confirmed'
        );

        if (!booking) {
          throw new Error('You must have a confirmed booking.');
        }

        if (!this.hasEventEnded(booking)) {
          throw new Error('You can only review completed events.');
        }

        const reviews = this.readDemo();

        if (reviews.some(r => r.bookingId === input.bookingId)) {
          throw new Error('You have already reviewed this event.');
        }

        const now = new Date().toISOString();

        const review: Review = {
          id: crypto.randomUUID(),
          eventId: input.eventId,
          bookingId: input.bookingId,
          attendeeEmail: booking.attendeeEmail,
          rating: input.rating,
          comment: input.comment.trim(),
          createdAt: now,
          updatedAt: now
        };

        localStorage.setItem(
          this.demoKey,
          JSON.stringify([...reviews, review])
        );

        return review;
      })
    );
  }

  // Edit a review
  update(
    id: string,
    rating: number,
    comment: string,
    demo: boolean
  ): Observable<Review> {

    if (!Number.isInteger(rating) ||
        rating < 1 || rating > 5 ||
        !comment.trim()) {
      return throwError(() => new Error('Enter a valid rating and review.'));
    }

    if (!demo) {
      return this.http.put<{ review: Review }>(
        `${this.url}/${encodeURIComponent(id)}`,
        { rating, comment: comment.trim() },
        { withCredentials: true }
      ).pipe(map(response => response.review));
    }

    return this.bookings.listMine(true).pipe(
      map(bookings => {
        const reviews = this.readDemo();
        const index = reviews.findIndex(r => r.id === id);

        if (index === -1) {
          throw new Error('Review not found.');
        }

        if (!bookings.some(b => b.id === reviews[index].bookingId)) {
          throw new Error('You cannot edit this review.');
        }

        reviews[index] = {
          ...reviews[index],
          rating,
          comment: comment.trim(),
          updatedAt: new Date().toISOString()
        };

        localStorage.setItem(this.demoKey, JSON.stringify(reviews));

        return reviews[index];
      })
    );
  }

  // Delete a review
  delete(id: string, demo: boolean): Observable<void> {

    if (!demo) {
      return this.http.delete<void>(
        `${this.url}/${encodeURIComponent(id)}`,
        { withCredentials: true }
      );
    }

    return this.bookings.listMine(true).pipe(
      map(bookings => {
        const reviews = this.readDemo();
        const review = reviews.find(r => r.id === id);

        if (!review) {
          throw new Error('Review not found.');
        }

        if (!bookings.some(b => b.id === review.bookingId)) {
          throw new Error('You cannot delete this review.');
        }

        localStorage.setItem(
          this.demoKey,
          JSON.stringify(reviews.filter(r => r.id !== id))
        );
      })
    );
  }

  // Calculate average event rating
  getAverageRating(eventId: string, demo: boolean): Observable<number> {
    return this.getEventReviews(eventId, demo).pipe(
      map(reviews => {
        if (!reviews.length) return 0;

        const total = reviews.reduce(
          (sum, review) => sum + review.rating, 0
        );

        return Number((total / reviews.length).toFixed(1));
      })
    );
  }

  // Read demo reviews from browser storage
  private readDemo(): Review[] {
    const raw = localStorage.getItem(this.demoKey);

    if (!raw) return [];

    try {
      const reviews: unknown = JSON.parse(raw);

      if (!Array.isArray(reviews)) {
        throw new Error();
      }

      return reviews as Review[];

    } catch {
      throw new Error('Saved reviews could not be read.');
    }
  }
}