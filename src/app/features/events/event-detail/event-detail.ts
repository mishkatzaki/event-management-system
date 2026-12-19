import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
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
  readonly event = new BehaviorSubject<EventItem | undefined>(undefined);
  readonly loading = new BehaviorSubject(true);
  readonly reviews = new BehaviorSubject<Review[]>([]);
  readonly hasEnded = hasEnded;

  constructor(
    activatedRoute: ActivatedRoute,
    campaigns: CampaignService,
    events: EventService,
    reviewService: ReviewService
  ) {
    const route = activatedRoute.snapshot;
    const id = route.paramMap.get('id') ?? '';
    const campaign = route.queryParamMap.get('campaign');

    if (campaign) campaigns.recordClick(campaign).subscribe({ error: () => undefined });

    events.getEvent(id).subscribe({
      next: event => {
        this.event.next(event);
        this.loading.next(false);
      },
      error: () => this.loading.next(false)
    });

    reviewService.getEventReviews(id).subscribe({
      next: reviews => this.reviews.next(reviews),
      error: () => this.reviews.next([])
    });
  }

  rating() {
    return averageRating(this.reviews.value);
  }
}
