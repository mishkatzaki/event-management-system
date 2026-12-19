import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { BookingService } from '../../core/service/booking.service';
import { Booking } from '../../models/booking.model';
import { Dashboard } from './dashboard';

describe('Attendee dashboard', () => {
  const day = 86_400_000;
  const booking = (id: string, offset: number) => ({
    id,
    ticketId: `TKT-${id}`,
    event: { id, title: `Event ${id}`, date: '2027-01-14', startsAt: new Date(Date.now() + offset).toISOString() }
  }) as Booking;
  const listMine = vi.fn();

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: BookingService, useValue: { listMine } }]
    });
  });

  function render() {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    return { page: fixture.componentInstance, text: fixture.nativeElement.textContent as string };
  }

  it('shows registered events, sorted upcoming tickets and notifications', () => {
    listMine.mockReturnValue(of([booking('later', 5 * day), booking('past', -day), booking('next', day)]));
    const { page, text } = render();
    expect(page.upcoming().map(item => item.id)).toEqual(['next', 'later']);
    expect(page.notifications()).toEqual([
      'Event next is tomorrow.',
      'Event later starts in 5 days.',
      'Event past has finished. You can share your review.'
    ]);
    expect(text).toContain('TKT-next');
    expect(text).not.toContain('TKT-past');
    expect(text).toContain('Event past');
  });

  it('shows the empty state', () => {
    listMine.mockReturnValue(of([]));
    expect(render().text).toContain('No registered events yet');
  });

  it('shows an error when bookings fail to load', () => {
    listMine.mockReturnValue(throwError(() => new Error()));
    expect(render().text).toContain('could not be loaded');
  });
});
