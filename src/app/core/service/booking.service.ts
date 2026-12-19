import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Booking, BookingInput, TicketOption } from '../../models/booking.model';

@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/bookings';
  private readonly options = { withCredentials: true };

  readonly ticketOptions: TicketOption[] = [
    { id: 'general', label: 'General admission', quantity: 1 },
    { id: 'pair', label: 'Pair admission', quantity: 2 }
  ];

  create(input: BookingInput): Observable<Booking> {
    return this.http.post<{ booking: Booking }>(this.url, input, this.options)
      .pipe(map(response => response.booking));
  }

  listMine(): Observable<Booking[]> {
    return this.http.get<{ bookings: Booking[] }>(`${this.url}/mine`, this.options)
      .pipe(map(response => response.bookings));
  }

  getBooking(id: string): Observable<Booking> {
    return this.http.get<{ booking: Booking }>(`${this.url}/${id}`, this.options)
      .pipe(map(response => response.booking));
  }
}
