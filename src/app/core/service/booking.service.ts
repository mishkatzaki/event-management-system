import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer, map, throwError } from 'rxjs';
import { Booking, BookingInput, TicketOption } from '../../models/booking.model';
import { EventItem } from '../../models/event.model';
import { EventService } from './event.service';

@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly http = inject(HttpClient);
  private readonly events = inject(EventService);
  private readonly url = 'http://localhost:3000/api/bookings';
  private readonly options = { withCredentials: true };
  private readonly demoKey = 'eventline.demo.bookings.v1';

  getEvent(id: string, demo: boolean): Observable<EventItem | undefined> {
    return demo
      ? this.http.get<EventItem[]>('/data/events.json').pipe(map(events => events.find(event => event.id === id)))
      : this.events.getEvent(id);
  }

  ticketOptions(event: EventItem): TicketOption[] {
    return [
      { id: 'general', label: 'General admission - 1 ticket', quantity: 1, unitPrice: event.price },
      { id: 'pair', label: 'Pair admission - 2 tickets', quantity: 2, unitPrice: event.price }
    ];
  }

  create(input: BookingInput, demo: boolean): Observable<Booking> {
    if (!demo) {
      // The API must validate the ticket type and calculate the total itself.
      return this.http.post<{ booking: Booking }>(this.url, input, {
        ...this.options, headers: { 'Idempotency-Key': input.requestId }
      }).pipe(map(response => response.booking));
    }

    return this.getEvent(input.eventId, true).pipe(map(event => {
      if (!event) throw new Error('This event is no longer available.');
      const option = this.ticketOptions(event).find(option => option.id === input.ticketTypeId);
      if (!option || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.attendeeEmail.trim())) {
        throw new Error('Choose a ticket type and enter a valid email address.');
      }
      const stored = this.readDemo();
      const existing = stored.find(item => item.requestId === input.requestId);
      if (existing) return existing.booking;
      const booking: Booking = {
        id: crypto.randomUUID(),
        ticketId: `EL-${crypto.randomUUID().toUpperCase()}`,
        event, ticketType: option.label.split(' - ')[0], quantity: option.quantity,
        attendeeEmail: input.attendeeEmail.trim(), total: option.unitPrice * option.quantity,
        currency: event.currency, status: 'Confirmed', createdAt: new Date().toISOString()
      };
      // Only demo bookings use browser storage. API failures never create local bookings.
      localStorage.setItem(this.demoKey, JSON.stringify([...stored, { requestId: input.requestId, booking }]));
      return booking;
    }));
  }

  listMine(demo: boolean): Observable<Booking[]> {
    return demo
      ? defer(() => [this.readDemo().map(item => item.booking).reverse()])
      : this.http.get<{ bookings: Booking[] }>(`${this.url}/mine`, this.options).pipe(map(response => response.bookings));
  }

  getBooking(id: string, demo: boolean): Observable<Booking> {
    if (!demo) return this.http.get<{ booking: Booking }>(`${this.url}/${encodeURIComponent(id)}`, this.options)
      .pipe(map(response => response.booking));
    return defer(() => {
      const booking = this.readDemo().find(item => item.booking.id === id)?.booking;
      return booking ? [booking] : throwError(() => new Error('Booking not found.'));
    });
  }

  private readDemo(): Array<{ requestId: string; booking: Booking }> {
    const raw = localStorage.getItem(this.demoKey);
    if (!raw) return [];
    let stored: unknown;
    try { stored = JSON.parse(raw); } catch { throw new Error('Saved demo bookings could not be read.'); }
    if (!Array.isArray(stored) || stored.some(item => !item?.booking?.id || !item?.booking?.event?.title)) {
      throw new Error('Saved demo bookings could not be read.');
    }
    return stored;
  }
}
