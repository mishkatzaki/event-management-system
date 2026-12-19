import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { MyEvents } from './my-events';

describe('My Events', () => {
  const api = '/api';
  const organizer = { id: 'owner', fullName: 'Test User', email: 'test@example.com', role: 'Organizer' };
  const event = {
    id: 'event-1',
    title: 'Design Workshop',
    description: 'A workshop on accessible design.',
    category: 'Workshop',
    location: 'Room 4',
    startsAt: '2027-01-20T14:30:00.000Z',
    schedule: '',
    imageUrl: '',
    videoUrl: '',
    ticketTypes: [{ name: 'VIP', price: 200, capacity: 50 }],
    salesOpen: true,
    currency: 'EGP',
    organizer: 'Test User'
  };
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('checks the organizer session and lists, creates, edits and deletes events', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/my-events', MyEvents);
    const session = await vi.waitFor(() => http.expectOne(`${api}/auth/me`));
    expect(session.request.withCredentials).toBe(true);
    session.flush({ user: organizer });
    const page = await navigation;
    const list = http.expectOne({ method: 'GET', url: `${api}/events/mine` });
    expect(list.request.withCredentials).toBe(true);
    list.flush({ events: [{ ...event, id: 'existing', title: 'Existing Event' }] });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Existing Event');

    page.openEditor();
    page.save();
    http.expectNone({ method: 'POST', url: `${api}/events` });
    page.form.setValue({
      title: ' Design Workshop ',
      description: event.description,
      category: event.category,
      location: event.location,
      startsAt: event.startsAt,
      schedule: '',
      imageUrl: '',
      videoUrl: '',
      ticketTypes: [{ name: 'VIP', price: 200, capacity: 50 }]
    });
    page.save();
    const create = http.expectOne({ method: 'POST', url: `${api}/events` });
    expect(create.request.withCredentials).toBe(true);
    const { id, currency, organizer: owner, salesOpen, ...input } = event;
    expect(create.request.body).toEqual(input);
    create.flush({ event }, { status: 201, statusText: 'Created' });

    page.openEditor(event);
    const title = 'Updated Workshop';
    page.form.controls.title.setValue(title);
    page.save();
    const update = http.expectOne({ method: 'PUT', url: `${api}/events/${id}` });
    expect(update.request.withCredentials).toBe(true);
    expect(update.request.body).toEqual({ ...input, title });
    const saved = { ...event, title };
    update.flush({ event: saved });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain(title);

    page.remove(saved);
    http.expectNone({ method: 'DELETE', url: `${api}/events/${id}` });
    page.confirmDelete(saved);
    page.remove(saved);
    const deletion = http.expectOne({ method: 'DELETE', url: `${api}/events/${id}` });
    expect(deletion.request.withCredentials).toBe(true);
    deletion.flush(null, { status: 204, statusText: 'No Content' });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).not.toContain(title);
  });

  it('redirects Attendees to their profile without requesting events', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/my-events');
    const session = await vi.waitFor(() => http.expectOne(`${api}/auth/me`));
    session.flush({ user: { ...organizer, role: 'Attendee' } });
    await navigation;
    expect(TestBed.inject(Router).url).toBe('/profile');
    http.expectNone(`${api}/events/mine`);
  });

  it('redirects guests to login without requesting events', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/my-events');
    const session = await vi.waitFor(() => http.expectOne(`${api}/auth/me`));
    session.flush(null, { status: 401, statusText: 'Unauthorized' });
    await navigation;
    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2Fmy-events');
    http.expectNone(`${api}/events/mine`);
  });
});
