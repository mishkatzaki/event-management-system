import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, forkJoin, map } from 'rxjs';
import { Booking } from '../../models/booking.model';
import { hasEnded } from '../../models/event.model';
import { Review } from '../../models/review.model';
import { BookingService } from '../../core/service/booking.service';
import { ReviewService } from '../../core/service/review.service';

@Component({
  selector: 'app-reviews',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './reviews.html',
  styleUrl: './reviews.css',
})
export class Reviews {
  readonly hasEnded = hasEnded;
  readonly bookings = new BehaviorSubject<Booking[]>([]);
  readonly reviews = new BehaviorSubject<Review[]>([]);
  readonly eventRatings = new BehaviorSubject<Record<string, number>>({});
  readonly loading = new BehaviorSubject(false);
  readonly error = new BehaviorSubject('');
  readonly message = new BehaviorSubject('');

  readonly activeBookingId = new BehaviorSubject('');
  readonly editingReviewId = new BehaviorSubject('');
  readonly form = new FormGroup({
    rating: new FormControl(5, { nonNullable: true, validators: [Validators.required, Validators.min(1), Validators.max(5)] }),
    comment: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(1000)] }),
    suggestions: new FormControl('', { nonNullable: true, validators: Validators.maxLength(1000) }),
  });

  constructor(private bookingService: BookingService, private reviewService: ReviewService) {
    this.load();
  }

  load(): void {
    this.loading.next(true);
    this.error.next('');

    forkJoin({
      bookings: this.bookingService.listMine(),
      reviews: this.reviewService.getMyReviews(),
    })
      .subscribe({
        next: (result) => {
          this.bookings.next(result.bookings);
          this.reviews.next(result.reviews);
          this.loading.next(false);
          this.loadRatings(result.bookings);
        },
        error: () => {
          this.error.next('Could not load reviews.');
          this.loading.next(false);
        },
      });
  }

  loadRatings(bookings: Booking[]): void {
    const ids = [...new Set(bookings.map((b) => b.event.id))];

    if (!ids.length) {
      this.eventRatings.next({});
      return;
    }

    forkJoin(
      ids.map((id) =>
        this.reviewService
          .getAverageRating(id)
          .pipe(map((rating) => [id, rating] as const)),
      ),
    )
      .subscribe((ratings) => this.eventRatings.next(Object.fromEntries(ratings)));
  }

  reviewForBooking(bookingId: string): Review | undefined {
    return this.reviews.value.find((r) => r.bookingId === bookingId);
  }

  openForm(booking: Booking, review?: Review): void {
    this.activeBookingId.next(booking.id);
    this.editingReviewId.next(review?.id ?? '');
    this.form.reset({ rating: review?.rating ?? 5, comment: review?.comment ?? '', suggestions: review?.suggestions ?? '' });
    this.message.next('');
    this.error.next('');
  }

  cancelForm(): void {
    this.activeBookingId.next('');
    this.editingReviewId.next('');
    this.form.reset();
  }

  save(booking: Booking): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const input = { eventId: booking.event.id, bookingId: booking.id, ...this.form.getRawValue() };
    const reviewId = this.editingReviewId.value;
    const request$ = reviewId ? this.reviewService.update(reviewId, input) : this.reviewService.create(input);

    request$.subscribe({
      next: () => {
        this.cancelForm();
        this.message.next('Your review was saved successfully.');
        this.load();
      },
      error: (err) => {
        this.error.next(err.error?.message || 'Could not save review.');
      },
    });
  }

  deleteReview(review: Review): void {
    if (!confirm('Are you sure you want to delete this review?')) {
      return;
    }

    this.reviewService
      .delete(review.id)
      .subscribe({
        next: () => {
          this.message.next('Review deleted successfully.');
          this.load();
        },
        error: (err) => {
          this.error.next(err.error?.message || 'Could not delete review.');
        },
      });
  }
}
