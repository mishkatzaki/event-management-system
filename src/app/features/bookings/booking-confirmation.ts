import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { combineLatest, switchMap, catchError, of, tap } from 'rxjs';
import { BookingService } from '../../core/service/booking.service';
import { Booking } from '../../models/booking.model';

@Component({
  selector: 'app-booking-confirmation', standalone: true, imports: [CommonModule, RouterLink],
  templateUrl: './booking-confirmation.html', styleUrl: './bookings.css'
})
export class BookingConfirmation {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(BookingService);
  private readonly destroyRef = inject(DestroyRef);
  readonly booking = signal<Booking | undefined>(undefined);
  readonly loading = signal(true);
  readonly demo = signal(false);

  constructor() {
    combineLatest([this.route.paramMap, this.route.queryParamMap]).pipe(
      tap(([, query]) => { this.demo.set(query.get('demo') === '1'); this.loading.set(true); this.booking.set(undefined); }),
      switchMap(([params]) => this.service.getBooking(params.get('id') ?? '', this.demo()).pipe(catchError(() => of(undefined)))),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(booking => { this.booking.set(booking); this.loading.set(false); });
  }
}
