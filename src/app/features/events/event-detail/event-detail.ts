import { CommonModule } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, combineLatest, of, switchMap, tap } from 'rxjs';
import { EventService } from '../../../core/service/event.service';
import { ReviewService } from '../../../core/service/review.service';
import { EventItem } from '../../../models/event.model';
import { Review, averageRating } from '../../../models/review.model';

@Component({
  selector: 'app-event-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './event-detail.html',
  styleUrl: './event-detail.css'
})
export class EventDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly eventService = inject(EventService);
  private readonly reviewService = inject(ReviewService);
  private readonly destroyRef = inject(DestroyRef);

  readonly event = signal<EventItem | undefined>(undefined);
  readonly loading = signal(true);
  readonly reviews = signal<Review[]>([]);
  readonly rating = computed(() => averageRating(this.reviews()));

  constructor() {
    combineLatest([this.route.paramMap, this.route.queryParamMap])
      .pipe(
        tap(() => this.loading.set(true)),
        switchMap(([params, query]) => {
          const id = params.get('id') ?? '';
          const demo = query.get('demo') === '1';
          return combineLatest([
            this.eventService.getEvent(id, demo).pipe(catchError(() => of(undefined))),
            this.reviewService.getEventReviews(id, demo).pipe(catchError(() => of([])))
          ]);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(([event, reviews]) => {
        this.event.set(event);
        this.reviews.set(reviews);
        this.loading.set(false);
      });
  }

  hideImage(event: Event): void {
    (event.target as HTMLImageElement).hidden = true;
  }
}
