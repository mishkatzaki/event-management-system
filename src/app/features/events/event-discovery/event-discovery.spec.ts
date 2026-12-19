import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { EventDiscovery } from './event-discovery';
import { EventService } from '../../../core/service/event.service';

describe('Event discovery filters', () => {
  const base = { description: '', location: 'Cairo', ticketTypes: [{ name: 'General', price: 100, capacity: 10 }], currency: 'EGP', organizer: 'Eventline' };
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: EventService, useValue: { getEvents: () => of([
      { ...base, id: 'one', title: 'Design Workshop', category: 'Workshop', startsAt: '2027-01-14T12:00:00Z' },
      { ...base, id: 'two', title: 'Music night', category: 'Music', startsAt: '2027-01-28T12:00:00Z' }
    ]) } }] });
  });

  it('combines name, category and inclusive date filters and resets them', () => {
    const page = TestBed.createComponent(EventDiscovery).componentInstance;
    page.filtersForm.setValue({ query: 'DESIGN', category: 'Workshop', location: 'Cairo', fromDate: '2027-01-14', toDate: '2027-01-14' });
    expect(page.filteredEvents().map(event => event.id)).toEqual(['one']);
    page.filtersForm.controls.category.setValue('Music');
    expect(page.filteredEvents()).toEqual([]);
    page.clearFilters();
    expect(page.filteredEvents().length).toBe(2);
  });

  it('rejects a reversed date range', () => {
    const page = TestBed.createComponent(EventDiscovery).componentInstance;
    page.filtersForm.patchValue({ fromDate: '2027-02-01', toDate: '2027-01-01' });
    expect(page.filtersForm.hasError('invalidDateRange')).toBe(true);
    expect(page.filteredEvents()).toEqual([]);
  });
});
