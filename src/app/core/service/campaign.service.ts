import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { CampaignInput, CampaignResult, CampaignStats, Promotion } from '../../models/campaign.model';

@Injectable({ providedIn: 'root' })
export class CampaignService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/campaigns';

  send(input: CampaignInput): Observable<CampaignResult> {
    return this.http.post<CampaignResult>(this.url, input);
  }

  getStats(eventId: string): Observable<CampaignStats[]> {
    return this.http.get<{ campaigns: CampaignStats[] }>(`${this.url}/event/${eventId}`)
      .pipe(map(response => response.campaigns));
  }

  listMine(): Observable<Promotion[]> {
    return this.http.get<{ campaigns: Promotion[] }>(`${this.url}/mine`)
      .pipe(map(response => response.campaigns));
  }

  recordClick(id: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/click`, {});
  }
}
