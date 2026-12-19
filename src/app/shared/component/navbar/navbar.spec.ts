
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { Navbar } from './navbar';
import { AuthService } from '../../../core/service/auth.service';
import { User } from '../../../models/user.model';

@Component({ template: '' })
class Page {}

describe('Shared navigation', () => {
  const user = signal<User | null>(null);

  beforeEach(() => {
    user.set(null);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'events', component: Page },
          { path: 'events/:id/book', component: Page },
          { path: 'bookings', component: Page },
          { path: 'bookings/:id', component: Page },
          { path: 'profile', component: Page },
          { path: 'reviews', component: Page },
          { path: 'login', component: Page }
        ]),
        {
          provide: AuthService,
          useValue: {
            currentUser: user,
            logout: () => of(undefined)
          }
        }
      ]
    });
  });

  it('keeps demo bookings reachable and highlights booking detail pages', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/bookings/example?demo=1');

    const fixture = TestBed.createComponent(Navbar);
    await fixture.whenStable();

    const links = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.nav-links a')
    );

    expect(links.map(link => link.textContent?.trim())).toEqual([
      'Discover',
      'Dashboard',
      'My tickets',
      'Reviews',
      'Profile'
    ]);

    expect(links[2].getAttribute('href')).toBe('/bookings?demo=1');
    expect(links[2].getAttribute('aria-current')).toBe('page');
    expect(links[0].getAttribute('href')).toBe('/events?demo=1');
    expect(links[4].getAttribute('href')).toBe('/profile');

    fixture.componentInstance.exitDemo();

    await fixture.whenStable();

    expect(router.url).toBe('/events');
  });

  it('only exposes organizer management to organizers and preserves logout', async () => {
    user.set({
      id: 'owner',
      fullName: 'Test',
      email: 'test@example.com',
      role: 'Organizer'
    });

    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('a[href="/my-events"]')
    ).toBeTruthy();

    user.update(value => ({ ...value!, role: 'Attendee' }));
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('a[href="/my-events"]')
    ).toBeNull();

    fixture.componentInstance.onLogout();

    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/login');
  });
});
