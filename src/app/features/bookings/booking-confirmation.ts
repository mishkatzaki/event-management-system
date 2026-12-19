import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { BookingService } from '../../core/service/booking.service';
import { Booking } from '../../models/booking.model';

@Component({
  selector: 'app-booking-confirmation',
  imports: [CommonModule, RouterLink],
  templateUrl: './booking-confirmation.html',
  styleUrl: './bookings.css'
})
export class BookingConfirmation {
  readonly booking = new BehaviorSubject<Booking | undefined>(undefined);
  readonly loading = new BehaviorSubject(true);

  constructor(route: ActivatedRoute, service: BookingService) {
    const id = route.snapshot.paramMap.get('id') ?? '';
    service.getBooking(id).subscribe({
      next: booking => {
        this.booking.next(booking);
        this.loading.next(false);
      },
      error: () => this.loading.next(false)
    });
  }
}
