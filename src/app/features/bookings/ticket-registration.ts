import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from '../../core/service/auth.service';
import { BookingService } from '../../core/service/booking.service';
import { EventService } from '../../core/service/event.service';
import { EventItem, hasEnded } from '../../models/event.model';

@Component({
  selector: 'app-ticket-registration',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './ticket-registration.html',
  styleUrl: './bookings.css'
})
export class TicketRegistration {
  private readonly requestId = crypto.randomUUID();
  readonly eventId: string;

  readonly event = new BehaviorSubject<EventItem | undefined>(undefined);
  readonly loading = new BehaviorSubject(true);
  readonly saving = new BehaviorSubject(false);
  readonly error = new BehaviorSubject('');
  readonly hasEnded = hasEnded;

  readonly form = new FormGroup({
    ticketType: new FormControl('', { nonNullable: true, validators: Validators.required }),
    quantity: new FormControl(1, { nonNullable: true, validators: [Validators.required, Validators.min(1), Validators.max(10), Validators.pattern(/^\d+$/)] }),
    attendeeEmail: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email, Validators.maxLength(254)] })
  });

  constructor(
    private router: Router,
    private bookings: BookingService,
    auth: AuthService,
    route: ActivatedRoute,
    events: EventService
  ) {
    this.eventId = route.snapshot.paramMap.get('id') ?? '';
    this.form.controls.attendeeEmail.setValue(auth.currentUser.value?.email ?? '');

    events.getEvent(this.eventId).subscribe({
      next: event => {
        this.event.next(event);
        this.form.controls.ticketType.setValue(event.ticketTypes[0].name);
        this.loading.next(false);
      },
      error: () => this.loading.next(false)
    });
  }

  total() {
    const { ticketType, quantity } = this.form.getRawValue();
    const type = this.event.value?.ticketTypes.find(item => item.name === ticketType);
    return (type?.price ?? 0) * quantity;
  }

  confirm(): void {
    this.form.markAllAsTouched();
    if (this.saving.value || this.form.invalid) return;

    this.error.next('');
    this.saving.next(true);
    this.bookings.create({ eventId: this.eventId, requestId: this.requestId, ...this.form.getRawValue() }).subscribe({
      next: booking => this.router.navigate(['/bookings', booking.id]),
      error: error => {
        this.error.next(error.error?.message || 'Booking could not be confirmed. Please try again.');
        this.saving.next(false);
      }
    });
  }
}
