import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BookingService } from '../../core/service/booking.service';
import { Booking } from '../../models/booking.model';

@Component({
  selector: 'app-booking-confirmation',
  imports: [CommonModule, RouterLink],
  templateUrl: './booking-confirmation.html',
  styleUrl: './bookings.css'
})
export class BookingConfirmation {
  readonly booking = signal<Booking | undefined>(undefined);
  readonly loading = signal(true);

  constructor() {
    const id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
    inject(BookingService).getBooking(id).subscribe({
      next: booking => {
        this.booking.set(booking);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }
}
