import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { EventService } from './event.service';

describe('Public event discovery API', () => {
  let http: HttpTestingController;
  let service: EventService;
  const record = { id: 'one', title: 'Workshop', price: 250 };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(EventService);
  });
  afterEach(() => http.verify());

  it('loads all events', () => {
    const next = vi.fn();
    service.getEvents().subscribe(next);
    http.expectOne('/api/events').flush({ events: [record] });
    expect(next).toHaveBeenCalledWith([record]);
  });

  it('loads one event', () => {
    const next = vi.fn();
    service.getEvent('one').subscribe(next);
    http.expectOne('/api/events/one').flush({ event: record });
    expect(next).toHaveBeenCalledWith(record);
  });

  it('passes HTTP errors to the page', () => {
    const error = vi.fn();
    service.getEvents().subscribe({ error });
    http.expectOne('/api/events').flush({}, { status: 500, statusText: 'Server error' });
    expect(error).toHaveBeenCalled();
  });
});
