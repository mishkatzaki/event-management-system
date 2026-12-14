import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { EventInput, ManagedEvent } from '../../models/event.model';

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly http = inject(HttpClient);
  private readonly url = 'http://localhost:3000/api/events';
  private readonly options = { withCredentials: true };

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
}
