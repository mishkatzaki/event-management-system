import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { EventInput, EventItem } from '../../models/event.model';

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/events';
  private readonly options = { withCredentials: true };

  getEvents(): Observable<EventItem[]> {
    return this.http.get<{ events: EventItem[] }>(this.url).pipe(map(response => response.events));
  }

  getEvent(id: string): Observable<EventItem> {
    return this.http.get<{ event: EventItem }>(`${this.url}/${id}`).pipe(map(response => response.event));
  }

  listMine(): Observable<EventItem[]> {
    return this.http.get<{ events: EventItem[] }>(`${this.url}/mine`, this.options)
      .pipe(map(response => response.events));
  }

  create(event: EventInput): Observable<EventItem> {
    return this.http.post<{ event: EventItem }>(this.url, event, this.options)
      .pipe(map(response => response.event));
  }

  update(id: string, event: EventInput): Observable<EventItem> {
    return this.http.put<{ event: EventItem }>(`${this.url}/${id}`, event, this.options)
      .pipe(map(response => response.event));
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`, this.options);
  }
}
