import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BookingService } from '../../core/service/booking.service';
import { Booking } from '../../models/booking.model';

@Component({
  selector: 'app-my-bookings', standalone: true, imports: [CommonModule, RouterLink],
  templateUrl: './my-bookings.html', styleUrl: './bookings.css'
})
export class MyBookings {
  private readonly service = inject(BookingService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  readonly demo = signal(false);
  readonly bookings = signal<Booking[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(query => {
      this.demo.set(query.get('demo') === '1'); this.bookings.set([]); this.load();
    });
  }

  load(): void {
    this.loading.set(true); this.error.set('');
    this.service.listMine(this.demo()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: bookings => { this.bookings.set(bookings); this.loading.set(false); },
      error: () => { this.error.set('Bookings could not be loaded. Please try again.'); this.loading.set(false); }
    });
  }
}
