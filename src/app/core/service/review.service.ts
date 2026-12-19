import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Review, ReviewInput, averageRating } from '../../models/review.model';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/reviews';
  private readonly options = { withCredentials: true };

  getEventReviews(eventId: string): Observable<Review[]> {
    return this.http.get<{ reviews: Review[] }>(`${this.url}/event/${eventId}`)
      .pipe(map(response => response.reviews));
  }

  getMyReviews(): Observable<Review[]> {
    return this.http.get<{ reviews: Review[] }>(`${this.url}/mine`, this.options)
      .pipe(map(response => response.reviews));
  }

  create(input: ReviewInput): Observable<Review> {
    return this.http.post<{ review: Review }>(this.url, input, this.options)
      .pipe(map(response => response.review));
  }

  update(id: string, rating: number, comment: string): Observable<Review> {
    return this.http.put<{ review: Review }>(`${this.url}/${id}`, { rating, comment }, this.options)
      .pipe(map(response => response.review));
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`, this.options);
  }

  getAverageRating(eventId: string): Observable<number> {
    return this.getEventReviews(eventId).pipe(map(averageRating));
  }
}
