import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { EventInput, EventItem, ManagedEvent } from '../../models/event.model';

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/events';
  private readonly options = { withCredentials: true };

  getEvents(demo = false): Observable<EventItem[]> {
    if (demo) return this.http.get<EventItem[]>('/data/events.json');
    return this.http.get<Array<EventItem | ManagedEvent> | { events: Array<EventItem | ManagedEvent> }>(this.url).pipe(
      map(response => (Array.isArray(response) ? response : response.events).map(event => this.toEventItem(event))),
      catchError((error: HttpErrorResponse) => error.status === 0
        ? this.http.get<EventItem[]>('/data/events.json')
        : throwError(() => error))
    );
  }

  getEvent(id: string, demo = false): Observable<EventItem | undefined> {
    if (demo) return this.getEvents(true).pipe(map(events => events.find(event => event.id === id)));
    return this.http.get<EventItem | ManagedEvent | { event: EventItem | ManagedEvent }>(`${this.url}/${encodeURIComponent(id)}`).pipe(
      map(response => this.toEventItem('event' in response ? response.event : response)),
      catchError((error: HttpErrorResponse) => error.status === 0
        ? this.getEvents().pipe(map(events => events.find(event => event.id === id)))
        : throwError(() => error))
    );
  }

  listMine() {
    return this.http.get<{ events: ManagedEvent[] }>(`${this.url}/mine`, this.options)
      .pipe(map(response => response.events));
  }

  create(event: EventInput) {
    return this.http.post<{ event: ManagedEvent }>(this.url, event, this.options)
      .pipe(map(response => response.event));
  }

  update(id: string, event: EventInput) {
    return this.http.put<{ event: ManagedEvent }>(
      `${this.url}/${encodeURIComponent(id)}`, event, this.options
    ).pipe(map(response => response.event));
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.url}/${encodeURIComponent(id)}`, this.options);
  }

  toEventItem(event: EventItem | ManagedEvent): EventItem {
    if ('date' in event) return event;

    const startsAt = new Date(event.startsAt);
    return {
      ...event,
      date: Number.isNaN(startsAt.getTime()) ? '' : `${startsAt.getFullYear()}-${String(startsAt.getMonth() + 1).padStart(2, '0')}-${String(startsAt.getDate()).padStart(2, '0')}`,
      startTime: Number.isNaN(startsAt.getTime())
        ? ''
        : new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(startsAt),
      price: event.price ?? 0,
      currency: event.currency ?? 'EGP',
      organizer: event.organizer ?? 'Eventline'
    };
  }
}
