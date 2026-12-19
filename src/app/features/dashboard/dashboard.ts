import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, forkJoin } from 'rxjs';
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
  readonly hasEnded = hasEnded;
  readonly bookings = new BehaviorSubject<Booking[]>([]);
  readonly updates = new BehaviorSubject<EventUpdate[]>([]);
  readonly promotions = new BehaviorSubject<Promotion[]>([]);
  readonly loading = new BehaviorSubject(true);
  readonly error = new BehaviorSubject('');

  constructor(
    private bookingService: BookingService,
    private messageService: MessageService,
    private campaignService: CampaignService
  ) {
    this.load();
  }

  upcoming() {
    return this.bookings.value
      .filter(booking => !hasEnded(booking.event))
      .sort((a, b) => a.event.startsAt.localeCompare(b.event.startsAt));
  }

  notifications() {
    return [
      ...this.upcoming().map(booking => `${booking.event.title} ${this.countdown(booking)}.`),
      ...this.bookings.value
        .filter(booking => hasEnded(booking.event))
        .map(booking => `${booking.event.title} has finished. You can share your review.`)
    ];
  }

  load(): void {
    this.loading.next(true);
    this.error.next('');
    forkJoin({
      bookings: this.bookingService.listMine(),
      updates: this.messageService.getUpdates(),
      promotions: this.campaignService.listMine()
    }).subscribe({
      next: result => {
        this.bookings.next(result.bookings);
        this.updates.next(result.updates);
        this.promotions.next(result.promotions);
        this.loading.next(false);
      },
      error: () => {
        this.error.next('Your dashboard could not be loaded. Please try again.');
        this.loading.next(false);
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
