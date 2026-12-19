import { CommonModule } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  ReactiveFormsModule,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { distinctUntilChanged, map } from 'rxjs';
import { EventService } from '../../../core/service/event.service';
import { EventItem } from '../../../models/event.model';

const dateRangeValidator: ValidatorFn = control => {
  const { fromDate, toDate } = control.value ?? {};
  return fromDate && toDate && fromDate > toDate
    ? { invalidDateRange: true }
    : null;
};

@Component({
  selector: 'app-event-discovery',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './event-discovery.html',
  styleUrl: './event-discovery.css'
})
export class EventDiscovery {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly eventService = inject(EventService);
  private readonly destroyRef = inject(DestroyRef);

  readonly events = signal<EventItem[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  private readonly currentFilters = signal({
    query: '',
    category: 'All',
    fromDate: '',
    toDate: ''
  });

  readonly filtersForm = this.fb.nonNullable.group(
    {
      query: ['', Validators.maxLength(80)],
      category: ['All'],
      fromDate: [''],
      toDate: ['']
    },
    { validators: dateRangeValidator }
  );

  readonly categories = computed(() =>
    [...new Set(this.events().map(event => event.category))].sort((a, b) =>
      a.localeCompare(b)
    )
  );

  readonly filteredEvents = computed(() => {
    const { query, category, fromDate, toDate } = this.currentFilters();
    const search = query.trim().toLocaleLowerCase();

    if (this.filtersForm.hasError('invalidDateRange')) {
      return [];
    }

    return this.events().filter(event => {
      const matchesQuery =
        !search ||
        event.title.toLocaleLowerCase().includes(search) ||
        event.location.toLocaleLowerCase().includes(search) ||
        event.category.toLocaleLowerCase().includes(search);
      const matchesCategory = category === 'All' || event.category === category;
      const matchesStart = !fromDate || event.date >= fromDate;
      const matchesEnd = !toDate || event.date <= toDate;

      return matchesQuery && matchesCategory && matchesStart && matchesEnd;
    });
  });

  constructor() {
    this.filtersForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.currentFilters.set(this.filtersForm.getRawValue()));

    this.route.queryParamMap
      .pipe(
        map(query => query.get('demo') === '1'),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(demo => this.loadEvents(demo));
  }

  loadEvents(demo: boolean): void {
    this.loading.set(true);
    this.eventService
      .getEvents(demo)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: events => {
          this.events.set(events);
          this.errorMessage.set('');
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set('Events could not be loaded. Please try again.');
          this.loading.set(false);
        }
      });
  }

  clearFilters(): void {
    this.filtersForm.reset({ query: '', category: 'All', fromDate: '', toDate: '' });
    this.filtersForm.markAsPristine();
    this.filtersForm.markAsUntouched();
  }

  trackEvent(_index: number, event: EventItem): string {
    return event.id;
  }

  hideImage(event: Event): void {
    (event.target as HTMLImageElement).hidden = true;
  }
}
