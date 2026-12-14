import { CommonModule } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, finalize, switchMap, catchError, of, tap } from 'rxjs';
import { AuthService } from '../../core/service/auth.service';
import { BookingService } from '../../core/service/booking.service';
import { EventItem } from '../../models/event.model';

@Component({
  selector: 'app-ticket-registration', standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './ticket-registration.html', styleUrl: './bookings.css'
})
export class TicketRegistration {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(BookingService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  readonly event = signal<EventItem | undefined>(undefined);
  readonly demo = signal(false);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  private requestId = crypto.randomUUID();
  private previousInput = '';
  private completedBookingId = '';
  readonly form = inject(FormBuilder).nonNullable.group({
    ticketTypeId: ['general', Validators.required],
    attendeeEmail: [this.auth.currentUser()?.email ?? '', [Validators.required, Validators.email, Validators.maxLength(254)]]
  });
  private readonly selectedId = toSignal(this.form.controls.ticketTypeId.valueChanges, { initialValue: 'general' });
  readonly options = computed(() => this.event() ? this.service.ticketOptions(this.event()!) : []);
  readonly selected = computed(() => this.options().find(option => option.id === this.selectedId()));
  readonly total = computed(() => (this.selected()?.unitPrice ?? 0) * (this.selected()?.quantity ?? 0));

  constructor() {
    combineLatest([this.route.paramMap, this.route.queryParamMap]).pipe(
      tap(([, query]) => {
        this.demo.set(query.get('demo') === '1'); this.loading.set(true); this.error.set('');
        this.event.set(undefined); this.requestId = crypto.randomUUID(); this.previousInput = ''; this.completedBookingId = '';
      }),
      switchMap(([params]) => this.service.getEvent(params.get('id') ?? '', this.demo()).pipe(
        catchError(() => { this.error.set('The event could not be loaded. Please try again.'); return of(undefined); })
      )), takeUntilDestroyed(this.destroyRef)
    ).subscribe(event => { this.event.set(event); this.loading.set(false); });
  }

  confirm(): void {
    if (this.saving()) return;
    if (this.completedBookingId) { this.openConfirmation(this.completedBookingId); return; }
    this.error.set('');
    this.form.markAllAsTouched();
    const event = this.event();
    if (this.form.invalid || !this.selected() || !event) return;
    const input = { eventId: event.id, ...this.form.getRawValue(), attendeeEmail: this.form.controls.attendeeEmail.value.trim() };
    const fingerprint = JSON.stringify(input);
    if (this.previousInput && this.previousInput !== fingerprint) this.requestId = crypto.randomUUID();
    this.previousInput = fingerprint;
    this.saving.set(true);
    this.service.create({ ...input, requestId: this.requestId
    }, this.demo()).pipe(finalize(() => this.saving.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: booking => { this.completedBookingId = booking.id; this.openConfirmation(booking.id); },
      error: error => this.error.set(error.status === 409 ? 'This ticket is no longer available. Choose another ticket.'
        : error.status === 401 ? 'Your session expired. Please log in again.'
        : 'Booking could not be confirmed. Please try again.')
    });
  }

  private openConfirmation(id: string): void {
    this.router.navigate(['/bookings', id], { queryParams: this.demo() ? { demo: '1' } : {} });
  }
}
