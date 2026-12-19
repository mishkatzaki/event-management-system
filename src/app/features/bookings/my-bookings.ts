import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { BookingService } from '../../core/service/booking.service';
import { Booking } from '../../models/booking.model';

@Component({
  selector: 'app-my-bookings',
  imports: [CommonModule, RouterLink],
  templateUrl: './my-bookings.html',
  styleUrl: './bookings.css'
})
export class MyBookings {
  readonly bookings = new BehaviorSubject<Booking[]>([]);
  readonly loading = new BehaviorSubject(false);
  readonly error = new BehaviorSubject('');

  constructor(private service: BookingService) {
    this.load();
  }

  load(): void {
    this.loading.next(true);
    this.error.next('');
    this.service.listMine().subscribe({
      next: bookings => {
        this.bookings.next(bookings);
        this.loading.next(false);
      },
      error: () => {
        this.error.next('Bookings could not be loaded. Please try again.');
        this.loading.next(false);
      }
    });
  }
}
