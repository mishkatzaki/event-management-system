import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CampaignService } from '../../../core/service/campaign.service';
import { EventService } from '../../../core/service/event.service';
import { ReviewService } from '../../../core/service/review.service';
import { EventItem, hasEnded } from '../../../models/event.model';
import { Review, averageRating } from '../../../models/review.model';
import { EventDiscussion } from '../event-discussion/event-discussion';

@Component({
  selector: 'app-event-detail',
  imports: [CommonModule, RouterLink, EventDiscussion],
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
    const route = inject(ActivatedRoute).snapshot;
    const id = route.paramMap.get('id') ?? '';
    const campaign = route.queryParamMap.get('campaign');

    if (campaign) inject(CampaignService).recordClick(campaign).subscribe({ error: () => undefined });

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
