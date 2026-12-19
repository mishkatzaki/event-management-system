import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, map } from 'rxjs';
import { Booking } from '../../models/booking.model';
import { eventStart } from '../../models/event.model';
import { Review } from '../../models/review.model';
import { BookingService } from '../../core/service/booking.service';
import { ReviewService } from '../../core/service/review.service';

@Component({
  selector: 'app-reviews',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './reviews.html',
  styleUrl: './reviews.css',
})
export class Reviews {
  private readonly bookingService = inject(BookingService);
  private readonly reviewService = inject(ReviewService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);

  readonly demo = signal(false);
  readonly bookings = signal<Booking[]>([]);
  readonly reviews = signal<Review[]>([]);
  readonly eventRatings = signal<Record<string, number>>({});
  readonly loading = signal(false);
  readonly error = signal('');
  readonly message = signal('');

  readonly activeBookingId = signal('');
  readonly editingReviewId = signal('');
  readonly form = inject(FormBuilder).nonNullable.group({
    rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
    comment: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(1000)]],
  });

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((query) => {
      this.demo.set(query.get('demo') === '1');
      this.load();
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');

    forkJoin({
      bookings: this.bookingService.listMine(this.demo()),
      reviews: this.reviewService.getMyReviews(this.demo()),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.bookings.set(result.bookings);
          this.reviews.set(result.reviews);
          this.loading.set(false);
          this.loadRatings(result.bookings);
        },
        error: () => {
          this.error.set('Could not load reviews.');
          this.loading.set(false);
        },
      });
  }

  loadRatings(bookings: Booking[]): void {
    const ids = [...new Set(bookings.map((b) => b.event.id))];

    if (!ids.length) {
      this.eventRatings.set({});
      return;
    }

    forkJoin(
      ids.map((id) =>
        this.reviewService
          .getAverageRating(id, this.demo())
          .pipe(map((rating) => ({ id, rating }))),
      ),
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((results) => {
        const ratings: Record<string, number> = {};

        results.forEach((item) => {
          ratings[item.id] = item.rating;
        });

        this.eventRatings.set(ratings);
      });
  }

  hasEnded(booking: Booking): boolean {
    return eventStart(booking.event).getTime() <= Date.now();
  }

  reviewForBooking(bookingId: string): Review | undefined {
    return this.reviews().find((r) => r.bookingId === bookingId);
  }

  openForm(booking: Booking, review?: Review): void {
    this.activeBookingId.set(booking.id);
    this.editingReviewId.set(review?.id ?? '');
    this.form.reset({ rating: review?.rating ?? 5, comment: review?.comment ?? '' });
    this.message.set('');
    this.error.set('');
  }

  cancelForm(): void {
    this.activeBookingId.set('');
    this.editingReviewId.set('');
    this.form.reset();
  }

  save(booking: Booking): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const { rating, comment } = this.form.getRawValue();
    const reviewId = this.editingReviewId();

    const request$ = reviewId
      ? this.reviewService.update(reviewId, rating, comment, this.demo())
      : this.reviewService.create(
          {
            eventId: booking.event.id,
            bookingId: booking.id,
            rating,
            comment: comment.trim(),
          },
          this.demo(),
        );

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.cancelForm();
        this.message.set('Your review was saved successfully.');
        this.load();
      },
      error: (err) => {
        this.error.set(err.error?.message || err.message || 'Could not save review.');
      },
    });
  }

  deleteReview(review: Review): void {
    if (!confirm('Are you sure you want to delete this review?')) {
      return;
    }

    this.reviewService
      .delete(review.id, this.demo())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.message.set('Review deleted successfully.');
          this.load();
        },
        error: (err) => {
          this.error.set(err.error?.message || err.message || 'Could not delete review.');
        },
      });
  }
}
