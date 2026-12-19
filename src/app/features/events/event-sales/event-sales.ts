import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { EMPTY, catchError, forkJoin, switchMap, timer } from 'rxjs';
import { CampaignService } from '../../../core/service/campaign.service';
import { EventService } from '../../../core/service/event.service';
import { CampaignStats } from '../../../models/campaign.model';
import { EventBooking, EventItem } from '../../../models/event.model';

@Component({
  selector: 'app-event-sales',
  imports: [
    CurrencyPipe, DatePipe, ReactiveFormsModule, RouterLink,
    MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatProgressBarModule
  ],
  templateUrl: './event-sales.html',
  styleUrl: './event-sales.css'
})
export class EventSales {
  private readonly eventService = inject(EventService);
  private readonly campaignService = inject(CampaignService);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  readonly event = signal<EventItem | undefined>(undefined);
  readonly bookings = signal<EventBooking[]>([]);
  readonly campaigns = signal<CampaignStats[]>([]);
  readonly sending = signal(false);
  readonly message = signal('');
  readonly error = signal('');

  readonly sales = computed(() => (this.event()?.ticketTypes ?? []).map(type => {
    const bookings = this.bookings().filter(booking => booking.ticketType === type.name);
    return { ...type, sold: bookings.reduce((sum, booking) => sum + booking.quantity, 0) };
  }));
  readonly ticketsSold = computed(() => this.bookings().reduce((sum, booking) => sum + booking.quantity, 0));
  readonly revenue = computed(() => this.bookings().reduce((sum, booking) => sum + booking.total, 0));

  readonly form = inject(FormBuilder).nonNullable.group({
    subject: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)]],
    message: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(1000)]]
  });

  constructor() {
    timer(0, 5000).pipe(
      switchMap(() => forkJoin({
        event: this.eventService.getEvent(this.id),
        bookings: this.eventService.getBookings(this.id),
        campaigns: this.campaignService.getStats(this.id)
      }).pipe(catchError(() => {
        this.error.set('Event sales could not be loaded.');
        return EMPTY;
      }))),
      takeUntilDestroyed()
    ).subscribe(result => {
      this.error.set('');
      this.event.set(result.event);
      this.bookings.set(result.bookings);
      this.campaigns.set(result.campaigns);
    });
  }

  toggleSales(event: EventItem): void {
    this.eventService.setSales(event.id, !event.salesOpen).subscribe({
      next: updated => this.event.set(updated),
      error: () => this.error.set('Ticket sales could not be changed.')
    });
  }

  sendCampaign(formView: FormGroupDirective): void {
    if (this.form.invalid || this.sending()) return;

    this.message.set('');
    this.sending.set(true);
    this.campaignService.send({ eventId: this.id, ...this.form.getRawValue() }).subscribe({
      next: result => {
        this.sending.set(false);
        formView.resetForm();
        this.message.set(`Campaign shared with ${result.recipients} interested users. Emails sent: ${result.emailed}.`);
      },
      error: () => {
        this.sending.set(false);
        this.message.set('The campaign could not be sent.');
      }
    });
  }
}
