import { CommonModule, formatDate } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  ReactiveFormsModule,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EventService } from '../../../core/service/event.service';
import { EventItem, lowestPrice } from '../../../models/event.model';

const dateRangeValidator: ValidatorFn = control => {
  const { fromDate, toDate } = control.value ?? {};
  return fromDate && toDate && fromDate > toDate
    ? { invalidDateRange: true }
    : null;
};

@Component({
  selector: 'app-event-discovery',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './event-discovery.html',
  styleUrl: './event-discovery.css'
})
export class EventDiscovery {
  private readonly fb = inject(FormBuilder);
  private readonly eventService = inject(EventService);
  private readonly destroyRef = inject(DestroyRef);

  readonly events = signal<EventItem[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  private readonly currentFilters = signal({
    query: '',
    category: 'All',
    location: 'All',
    fromDate: '',
    toDate: ''
  });

  readonly filtersForm = this.fb.nonNullable.group(
    {
      query: ['', Validators.maxLength(80)],
      category: ['All'],
      location: ['All'],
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

  readonly locations = computed(() => [...new Set(this.events().map(event => event.location))].sort());
  readonly lowestPrice = lowestPrice;

  readonly filteredEvents = computed(() => {
    const { query, category, location, fromDate, toDate } = this.currentFilters();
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
      const matchesLocation = location === 'All' || event.location === location;
      const date = formatDate(event.startsAt, 'yyyy-MM-dd', 'en-US');
      const matchesStart = !fromDate || date >= fromDate;
      const matchesEnd = !toDate || date <= toDate;

      return matchesQuery && matchesCategory && matchesLocation && matchesStart && matchesEnd;
    });
  });

  constructor() {
    this.filtersForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.currentFilters.set(this.filtersForm.getRawValue()));

    this.loadEvents();
  }

  loadEvents(): void {
    this.loading.set(true);
    this.eventService
      .getEvents()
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
    this.filtersForm.reset({ query: '', category: 'All', location: 'All', fromDate: '', toDate: '' });
    this.filtersForm.markAsPristine();
    this.filtersForm.markAsUntouched();
  }

  trackEvent(_index: number, event: EventItem): string {
    return event.id;
  }
}
