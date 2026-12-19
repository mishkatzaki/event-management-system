import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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
  private readonly router = inject(Router);
  private readonly bookings = inject(BookingService);
  private readonly auth = inject(AuthService);
  private readonly requestId = crypto.randomUUID();
  readonly eventId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  readonly event = signal<EventItem | undefined>(undefined);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly hasEnded = hasEnded;

  readonly form = inject(FormBuilder).nonNullable.group({
    ticketType: ['', Validators.required],
    quantity: [1, [Validators.required, Validators.min(1), Validators.max(10), Validators.pattern(/^\d+$/)]],
    attendeeEmail: [this.auth.currentUser()?.email ?? '', [Validators.required, Validators.email, Validators.maxLength(254)]]
  });

  private readonly values = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  readonly total = computed(() => {
    const type = this.event()?.ticketTypes.find(item => item.name === this.values().ticketType);
    return (type?.price ?? 0) * (this.values().quantity ?? 0);
  });

  constructor() {
    inject(EventService).getEvent(this.eventId).subscribe({
      next: event => {
        this.event.set(event);
        this.form.controls.ticketType.setValue(event.ticketTypes[0].name);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  confirm(): void {
    this.form.markAllAsTouched();
    if (this.saving() || this.form.invalid) return;

    this.error.set('');
    this.saving.set(true);
    this.bookings.create({ eventId: this.eventId, requestId: this.requestId, ...this.form.getRawValue() }).subscribe({
      next: booking => this.router.navigate(['/bookings', booking.id]),
      error: error => {
        this.error.set(error.error?.message || 'Booking could not be confirmed. Please try again.');
        this.saving.set(false);
      }
    });
  }
}
