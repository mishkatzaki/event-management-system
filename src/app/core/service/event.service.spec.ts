import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { EventService } from './event.service';

describe('Public event discovery API', () => {
  let http: HttpTestingController;
  let service: EventService;
  const record = { id: 'one', title: 'Workshop', description: 'Learn design', category: 'Workshop', location: 'Cairo', startsAt: '2027-01-14T15:00:00Z' };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(EventService);
  });
  afterEach(() => http.verify());

  it('accepts the team response envelope and organizer date model', () => {
    service.getEvents().subscribe(events => {
      expect(events[0].id).toBe('one');
      expect(events[0].date).toBe('2027-01-14');
      expect(events[0].startTime).toBeTruthy();
    });
    http.expectOne('http://localhost:3000/api/events').flush({ events: [record] });
  });

  it('keeps an empty response empty', () => {
    service.getEvents().subscribe(events => expect(events).toEqual([]));
    http.expectOne('http://localhost:3000/api/events').flush([]);
    http.expectNone('/data/events.json');
  });

  it('loads sample data only when the API cannot be reached', () => {
    service.getEvents().subscribe(events => expect(events).toEqual([]));
    http.expectOne('http://localhost:3000/api/events').error(new ProgressEvent('error'));
    http.expectOne('/data/events.json').flush([]);
  });

  it('preserves HTTP errors instead of substituting demo events', () => {
    service.getEvents().subscribe({ next: () => { throw new Error('Unexpected success'); }, error: error => expect(error.status).toBe(500) });
    http.expectOne('http://localhost:3000/api/events').flush({}, { status: 500, statusText: 'Server error' });
    http.expectNone('/data/events.json');
  });

  it('unwraps an individual event and does not hide a missing API event', () => {
    service.getEvent('one').subscribe(event => expect(event?.id).toBe('one'));
    http.expectOne('http://localhost:3000/api/events/one').flush({ event: record });
    service.getEvent('missing').subscribe({ error: error => expect(error.status).toBe(404) });
    http.expectOne('http://localhost:3000/api/events/missing').flush({}, { status: 404, statusText: 'Not found' });
    http.expectNone('/data/events.json');
  });
});
