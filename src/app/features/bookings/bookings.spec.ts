import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { Booking } from '../../models/booking.model';
import { EventItem } from '../../models/event.model';
import { TicketRegistration } from './ticket-registration';
import { BookingConfirmation } from './booking-confirmation';
import { MyBookings } from './my-bookings';
import { Login } from '../auth/login/login';

describe('Member 4 booking flow', () => {
  const api = '/api';
  const user = { id: 'attendee-1', fullName: 'Test Attendee', email: 'test@example.com', role: 'Attendee' };
  const event: EventItem = { id: 'event-1', title: 'Design Futures Workshop', description: 'Workshop',
    category: 'Workshop', startsAt: '2099-01-14T15:00:00Z', location: 'Cairo',
    schedule: '', imageUrl: '', videoUrl: '', salesOpen: true,
    ticketTypes: [{ name: 'General', price: 150, capacity: 10 }, { name: 'VIP', price: 300, capacity: 5 }], currency: 'EGP', organizer: 'Eventline' };
  const booking: Booking = { id: 'booking-1', ticketId: 'EL-12345', event, ticketType: 'Pair admission',
    quantity: 2, total: 300, currency: 'EGP', attendeeEmail: user.email, status: 'Confirmed', createdAt: '2026-12-14T12:00:00Z' };
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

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
    page.form.setValue({ ticketType: 'VIP', quantity: 2, attendeeEmail: user.email });
    TestBed.tick();
    expect(page.total()).toBe(600);
    page.confirm(); page.confirm();
    const request = http.expectOne({ method: 'POST', url: `${api}/bookings` });
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual({ eventId: event.id, ticketType: 'VIP', quantity: 2, attendeeEmail: user.email, requestId: expect.any(String) });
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
    const key = first.request.body.requestId;
    first.flush({ message: 'Failed' }, { status: 500, statusText: 'Server Error' });
    expect(page.error.value).toBe('Failed');
    page.confirm();
    const retry = http.expectOne(`${api}/bookings`);
    expect(retry.request.body.requestId).toBe(key);
    retry.flush({}, { status: 500, statusText: 'Server Error' });
    expect(page.error.value).toContain('could not be confirmed');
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
    const navigation = harness.navigateByUrl('/events/missing/book', TicketRegistration);
    (await vi.waitFor(() => http.expectOne(`${api}/auth/me`))).flush({ user });
    await navigation;
    http.expectOne(`${api}/events/missing`).flush({}, { status: 404, statusText: 'Not Found' });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Event not found');
  });

  it('closes registration for events that have ended', async () => {
    const { harness, page } = await openRegistration();
    page.event.next({ ...event, startsAt: '2020-01-01T10:00:00Z' });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Registration is closed');
    expect(harness.routeNativeElement?.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(true);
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
    expect(page.error.value).toContain('could not be loaded');
    page.load(); http.expectOne(`${api}/bookings/mine`).flush({ bookings: [booking] });
    expect(page.bookings.value).toEqual([booking]);
  });

  it('reports unavailable booking details instead of showing a false confirmation', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/bookings/missing', BookingConfirmation);
    (await vi.waitFor(() => http.expectOne(`${api}/auth/me`))).flush({ user });
    const page = await navigation;
    http.expectOne(`${api}/bookings/missing`).flush({}, { status: 404, statusText: 'Not Found' });
    harness.detectChanges();
    expect(page.booking.value).toBeUndefined();
    expect(harness.routeNativeElement?.textContent).toContain('Booking unavailable');
  });
});
