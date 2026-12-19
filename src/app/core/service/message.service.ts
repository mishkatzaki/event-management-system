import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Discussion, EventUpdate } from '../../models/message.model';

@Injectable({ providedIn: 'root' })
export class MessageService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/messages';

  getDiscussion(eventId: string): Observable<Discussion> {
    return this.http.get<Discussion>(`${this.url}/event/${eventId}`);
  }

  post(eventId: string, text: string, isUpdate: boolean): Observable<unknown> {
    return this.http.post(this.url, { eventId, text, isUpdate });
  }

  getUpdates(): Observable<EventUpdate[]> {
    return this.http.get<{ updates: EventUpdate[] }>(`${this.url}/updates`)
      .pipe(map(response => response.updates));
  }
}
