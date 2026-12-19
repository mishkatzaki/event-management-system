import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EventService } from '../../../core/service/event.service';
import { ReviewService } from '../../../core/service/review.service';
import { EventItem, hasEnded } from '../../../models/event.model';
import { Review, averageRating } from '../../../models/review.model';

@Component({
  selector: 'app-event-detail',
  imports: [CommonModule, RouterLink],
  templateUrl: './event-detail.html',
  styleUrl: './event-detail.css'
})
export class EventDetail {
  readonly event = signal<EventItem | undefined>(undefined);
  readonly loading = signal(true);
  readonly reviews = signal<Review[]>([]);
  readonly rating = computed(() => averageRating(this.reviews()));
  readonly hasEnded = hasEnded;

  constructor() {
    const id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

    inject(EventService).getEvent(id).subscribe({
      next: event => {
        this.event.set(event);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });

    inject(ReviewService).getEventReviews(id).subscribe({
      next: reviews => this.reviews.set(reviews),
      error: () => this.reviews.set([])
    });
  }
}
