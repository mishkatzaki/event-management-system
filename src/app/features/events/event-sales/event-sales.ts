import { AsyncPipe, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { FormControl, FormGroup, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { BehaviorSubject, EMPTY, Subscription, catchError, forkJoin, switchMap, timer } from 'rxjs';
import { CampaignService } from '../../../core/service/campaign.service';
import { EventService } from '../../../core/service/event.service';
import { CampaignStats } from '../../../models/campaign.model';
import { EventBooking, EventItem } from '../../../models/event.model';

@Component({
  selector: 'app-event-sales',
  imports: [
    AsyncPipe, CurrencyPipe, DatePipe, ReactiveFormsModule, RouterLink,
    MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatProgressBarModule
  ],
  templateUrl: './event-sales.html',
  styleUrl: './event-sales.css'
})
export class EventSales implements OnDestroy {
  private readonly id: string;
  private readonly subscription: Subscription;

  readonly event = new BehaviorSubject<EventItem | undefined>(undefined);
  readonly bookings = new BehaviorSubject<EventBooking[]>([]);
  readonly campaigns = new BehaviorSubject<CampaignStats[]>([]);
  readonly sending = new BehaviorSubject(false);
  readonly message = new BehaviorSubject('');
  readonly error = new BehaviorSubject('');

  readonly form = new FormGroup({
    subject: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)] }),
    message: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(1000)] })
  });

  constructor(
    private eventService: EventService,
    private campaignService: CampaignService,
    route: ActivatedRoute
  ) {
    this.id = route.snapshot.paramMap.get('id') ?? '';
    this.subscription = timer(0, 5000).pipe(
      switchMap(() => forkJoin({
        event: this.eventService.getEvent(this.id),
        bookings: this.eventService.getBookings(this.id),
        campaigns: this.campaignService.getStats(this.id)
      }).pipe(catchError(() => {
        this.error.next('Event sales could not be loaded.');
        return EMPTY;
      })))
    ).subscribe(result => {
      this.error.next('');
      this.event.next(result.event);
      this.bookings.next(result.bookings);
      this.campaigns.next(result.campaigns);
    });
  }

  sales() {
    return (this.event.value?.ticketTypes ?? []).map(type => {
      const bookings = this.bookings.value.filter(booking => booking.ticketType === type.name);
      return { ...type, sold: bookings.reduce((sum, booking) => sum + booking.quantity, 0) };
    });
  }

  ticketsSold() {
    return this.bookings.value.reduce((sum, booking) => sum + booking.quantity, 0);
  }

  revenue() {
    return this.bookings.value.reduce((sum, booking) => sum + booking.total, 0);
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  toggleSales(event: EventItem): void {
    this.eventService.setSales(event.id, !event.salesOpen).subscribe({
      next: updated => this.event.next(updated),
      error: () => this.error.next('Ticket sales could not be changed.')
    });
  }

  sendCampaign(formView: FormGroupDirective): void {
    if (this.form.invalid || this.sending.value) return;

    this.message.next('');
    this.sending.next(true);
    this.campaignService.send({ eventId: this.id, ...this.form.getRawValue() }).subscribe({
      next: result => {
        this.sending.next(false);
        formView.resetForm();
        this.message.next(`Campaign shared with ${result.recipients} interested users. Emails sent: ${result.emailed}.`);
      },
      error: () => {
        this.sending.next(false);
        this.message.next('The campaign could not be sent.');
      }
    });
  }
}
