import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { BookingService } from '../../core/service/booking.service';
import { Booking } from '../../models/booking.model';
import { EventItem } from '../../models/event.model';
import { TicketRegistration } from './ticket-registration';
import { BookingConfirmation } from './booking-confirmation';
import { MyBookings } from './my-bookings';
import { Login } from '../auth/login/login';

describe('Member 4 booking flow', () => {
  const api = 'http://localhost:3000/api';
  const user = { id: 'attendee-1', fullName: 'Test Attendee', email: 'test@example.com', role: 'Attendee' };
  const event: EventItem = { id: 'event-1', title: 'Design Futures Workshop', description: 'Workshop',
    category: 'Workshop', date: '2027-01-14', startTime: '5:00 PM', location: 'Cairo',
    price: 150, currency: 'EGP', organizer: 'Eventline' };
  const booking: Booking = { id: 'booking-1', ticketId: 'EL-12345', event, ticketType: 'Pair admission',
    quantity: 2, total: 300, currency: 'EGP', attendeeEmail: user.email, status: 'Confirmed', createdAt: '2026-12-14T12:00:00Z' };
  let http: HttpTestingController;

  beforeEach(() => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key)
    });
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => { http.verify(); vi.unstubAllGlobals(); });

  async function openRegistration() {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/events/event-1/book', TicketRegistration);
    (await vi.waitFor(() => http.expectOne(`${api}/auth/me`))).flush({ user });
    const page = await navigation;
    http.expectOne(`${api}/events/event-1`).flush({ event });
    harness.detectChanges();
    return { harness, page };
  }

  it('validates email, calculates ticket total, submits once and shows the confirmed booking', async () => {
    const { page, harness } = await openRegistration();
    page.form.patchValue({ attendeeEmail: 'invalid' }); page.confirm();
    http.expectNone({ method: 'POST', url: `${api}/bookings` });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Enter a valid email address.');
    page.form.setValue({ ticketTypeId: 'pair', attendeeEmail: user.email });
    TestBed.tick();
    expect(page.total()).toBe(300);
    page.confirm(); page.confirm();
    const request = http.expectOne({ method: 'POST', url: `${api}/bookings` });
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual({ eventId: event.id, ticketTypeId: 'pair', attendeeEmail: user.email, requestId: expect.any(String) });
    expect(request.request.headers.get('Idempotency-Key')).toBe(request.request.body.requestId);
    expect(request.request.body.total).toBeUndefined();
    request.flush({ booking }, { status: 201, statusText: 'Created' });
    (await vi.waitFor(() => http.expectOne(`${api}/bookings/booking-1`))).flush({ booking });
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/bookings/booking-1'));
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('You’re booked!');
    expect(harness.routeNativeElement?.textContent).toContain('EL-12345');
  });

  it('keeps HTTP errors visible and reuses the request key on retry', async () => {
    const { page } = await openRegistration();
    page.confirm();
    const first = http.expectOne(`${api}/bookings`);
    const key = first.request.headers.get('Idempotency-Key');
    first.flush({ message: 'Failed' }, { status: 500, statusText: 'Server Error' });
    expect(page.error()).toContain('could not be confirmed');
    expect(localStorage.getItem('eventline.demo.bookings.v1')).toBeNull();
    page.confirm();
    const retry = http.expectOne(`${api}/bookings`);
    expect(retry.request.headers.get('Idempotency-Key')).toBe(key);
    retry.flush({}, { status: 409, statusText: 'Conflict' });
    expect(page.error()).toContain('no longer available');
  });

  it('protects API booking routes and returns to the event after login', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/events/event-1/book');
    (await vi.waitFor(() => http.expectOne(`${api}/auth/me`))).flush({}, { status: 401, statusText: 'Unauthorized' });
    await navigation;
    expect(TestBed.inject(Router).url).toContain('/login?returnUrl=');
    http.expectNone(`${api}/events/event-1`);
    const login = await harness.navigateByUrl(TestBed.inject(Router).url, Login);
    login.loginForm.setValue({ email: user.email, password: 'test-password' }); login.onSubmit();
    http.expectOne(`${api}/auth/login`).flush({ user });
    (await vi.waitFor(() => http.expectOne(`${api}/events/event-1`))).flush({ event });
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/events/event-1/book'));
  });

  it('does not redirect login to an external return URL', async () => {
    const harness = await RouterTestingHarness.create();
    const login = await harness.navigateByUrl('/login?returnUrl=https%3A%2F%2Fexample.com', Login);
    login.loginForm.setValue({ email: user.email, password: 'test-password' }); login.onSubmit();
    http.expectOne(`${api}/auth/login`).flush({ user });
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/profile'));
  });

  it('shows missing events without allowing a booking', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/events/missing/book?demo=1', TicketRegistration);
    http.expectOne('/data/events.json').flush([event]);
    page.confirm(); harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Event not found');
    http.expectNone(`${api}/bookings`);
  });

  it('persists a free demo booking, avoids duplicates and reloads its details and list', async () => {
    const service = TestBed.inject(BookingService);
    const input = { eventId: event.id, ticketTypeId: 'general', attendeeEmail: user.email, requestId: 'retry-key' };
    let saved!: Booking;
    service.create(input, true).subscribe(value => saved = value);
    http.expectOne('/data/events.json').flush([{ ...event, price: 0 }]);
    service.create(input, true).subscribe(value => expect(value.id).toBe(saved.id));
    http.expectOne('/data/events.json').flush([{ ...event, price: 0 }]);
    expect(saved.total).toBe(0); expect(saved.ticketId).toMatch(/^EL-/);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(`/bookings/${saved.id}?demo=1`, BookingConfirmation);
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain(saved.ticketId);
    expect(harness.routeNativeElement?.textContent).toContain('Free');
    const list = await harness.navigateByUrl('/bookings?demo=1', MyBookings);
    expect(list.bookings().length).toBe(1);
    expect(list.bookings()[0].attendeeEmail).toBe(user.email);
    http.expectNone(`${api}/auth/me`);
  });

  it('lists only the signed-in users API bookings and handles empty and error states', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/bookings', MyBookings);
    (await vi.waitFor(() => http.expectOne(`${api}/auth/me`))).flush({ user });
    const page = await navigation;
    const list = http.expectOne(`${api}/bookings/mine`);
    expect(list.request.withCredentials).toBe(true); list.flush({ bookings: [] });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('No bookings yet');
    page.load(); http.expectOne(`${api}/bookings/mine`).flush({}, { status: 500, statusText: 'Server Error' });
    expect(page.error()).toContain('could not be loaded');
    page.load(); http.expectOne(`${api}/bookings/mine`).flush({ bookings: [booking] });
    expect(page.bookings()).toEqual([booking]);
  });

  it('reports unavailable booking details instead of showing a false confirmation', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/bookings/missing?demo=1', BookingConfirmation);
    expect(page.booking()).toBeUndefined(); harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Booking unavailable');
  });
});
