import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { BookingService } from '../../core/service/booking.service';
import { CampaignService } from '../../core/service/campaign.service';
import { MessageService } from '../../core/service/message.service';
import { Booking } from '../../models/booking.model';
import { Promotion } from '../../models/campaign.model';
import { hasEnded } from '../../models/event.model';
import { EventUpdate } from '../../models/message.model';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrls: ['../bookings/bookings.css', './dashboard.css']
})
export class Dashboard {
  private readonly bookingService = inject(BookingService);
  private readonly messageService = inject(MessageService);
  private readonly campaignService = inject(CampaignService);

  readonly hasEnded = hasEnded;
  readonly bookings = signal<Booking[]>([]);
  readonly updates = signal<EventUpdate[]>([]);
  readonly promotions = signal<Promotion[]>([]);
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
    forkJoin({
      bookings: this.bookingService.listMine(),
      updates: this.messageService.getUpdates(),
      promotions: this.campaignService.listMine()
    }).subscribe({
      next: result => {
        this.bookings.set(result.bookings);
        this.updates.set(result.updates);
        this.promotions.set(result.promotions);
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
