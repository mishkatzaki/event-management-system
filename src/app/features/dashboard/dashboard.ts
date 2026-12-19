import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookingService } from '../../core/service/booking.service';
import { Booking } from '../../models/booking.model';
import { hasEnded } from '../../models/event.model';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrls: ['../bookings/bookings.css', './dashboard.css']
})
export class Dashboard {
  private readonly service = inject(BookingService);

  readonly hasEnded = hasEnded;
  readonly bookings = signal<Booking[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly upcoming = computed(() =>
    this.bookings()
      .filter(booking => !hasEnded(booking.event))
      .sort((a, b) => a.event.startsAt.localeCompare(b.event.startsAt))
  );

  readonly notifications = computed(() => [
    ...this.upcoming().map(booking => `${booking.event.title} ${this.countdown(booking)}.`),
    ...this.bookings()
      .filter(booking => hasEnded(booking.event))
      .map(booking => `${booking.event.title} has finished. You can share your review.`)
  ]);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.service.listMine().subscribe({
      next: bookings => {
        this.bookings.set(bookings);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Your dashboard could not be loaded. Please try again.');
        this.loading.set(false);
      }
    });
  }

  private countdown(booking: Booking): string {
    const days = Math.round(
      (new Date(booking.event.startsAt).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86_400_000
    );
    if (days === 0) return 'is today';
    return days === 1 ? 'is tomorrow' : `starts in ${days} days`;
  }
}
