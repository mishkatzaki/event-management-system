import { CommonModule } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BookingService } from '../../core/service/booking.service';
import { Booking } from '../../models/booking.model';
import { eventStart } from '../../models/event.model';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrls: ['../bookings/bookings.css', './dashboard.css']
})
export class Dashboard {
  private readonly service = inject(BookingService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);

  readonly demo = signal(false);
  readonly bookings = signal<Booking[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly upcoming = computed(() =>
    this.bookings()
      .filter(booking => !this.hasEnded(booking))
      .sort((a, b) => eventStart(a.event).getTime() - eventStart(b.event).getTime())
  );

  readonly notifications = computed(() => [
    ...this.upcoming().map(booking => `${booking.event.title} ${this.countdown(booking)}.`),
    ...this.bookings()
      .filter(booking => this.hasEnded(booking))
      .map(booking => `${booking.event.title} has finished. You can share your review.`)
  ]);

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(query => {
      this.demo.set(query.get('demo') === '1');
      this.load();
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.service.listMine(this.demo()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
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

  hasEnded(booking: Booking): boolean {
    return eventStart(booking.event).getTime() <= Date.now();
  }

  private countdown(booking: Booking): string {
    const days = Math.round(
      (eventStart(booking.event).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86_400_000
    );
    if (days === 0) return 'is today';
    return days === 1 ? 'is tomorrow' : `starts in ${days} days`;
  }
}
