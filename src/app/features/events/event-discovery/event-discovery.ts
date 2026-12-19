import { AsyncPipe, DatePipe, formatDate } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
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
  imports: [AsyncPipe, DatePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './event-discovery.html',
  styleUrl: './event-discovery.css'
})
export class EventDiscovery {
  readonly events = new BehaviorSubject<EventItem[]>([]);
  readonly loading = new BehaviorSubject(true);
  readonly errorMessage = new BehaviorSubject('');

  readonly filtersForm = new FormGroup(
    {
      query: new FormControl('', { nonNullable: true, validators: Validators.maxLength(80) }),
      category: new FormControl('All', { nonNullable: true }),
      location: new FormControl('All', { nonNullable: true }),
      fromDate: new FormControl('', { nonNullable: true }),
      toDate: new FormControl('', { nonNullable: true })
    },
    { validators: dateRangeValidator }
  );

  readonly lowestPrice = lowestPrice;

  constructor(private eventService: EventService) {
    this.loadEvents();
  }

  categories() {
    return [...new Set(this.events.value.map(event => event.category))].sort((a, b) =>
      a.localeCompare(b)
    );
  }

  locations() {
    return [...new Set(this.events.value.map(event => event.location))].sort();
  }

  filteredEvents() {
    const { query, category, location, fromDate, toDate } = this.filtersForm.getRawValue();
    const search = query.trim().toLocaleLowerCase();

    if (this.filtersForm.hasError('invalidDateRange')) {
      return [];
    }

    return this.events.value.filter(event => {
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
  }

  loadEvents(): void {
    this.loading.next(true);
    this.eventService
      .getEvents()
      .subscribe({
        next: events => {
          this.events.next(events);
          this.errorMessage.next('');
          this.loading.next(false);
        },
        error: () => {
          this.errorMessage.next('Events could not be loaded. Please try again.');
          this.loading.next(false);
        }
      });
  }

  clearFilters(): void {
    this.filtersForm.reset({ query: '', category: 'All', location: 'All', fromDate: '', toDate: '' });
    this.filtersForm.markAsPristine();
    this.filtersForm.markAsUntouched();
  }
}
