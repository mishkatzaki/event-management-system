
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { Navbar } from './navbar';
import { AuthService } from '../../../core/service/auth.service';
import { User } from '../../../models/user.model';

@Component({ template: '' })
class Page {}

describe('Shared navigation', () => {
  const user = new BehaviorSubject<User | null>(null);

  beforeEach(() => {
    user.next(null);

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

  it('shows the main links and highlights booking detail pages', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/bookings/example');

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
      'Network',
      'Profile'
    ]);

    expect(links[2].getAttribute('href')).toBe('/bookings');
    expect(links[2].getAttribute('aria-current')).toBe('page');
    expect(links[0].getAttribute('href')).toBe('/events');
    expect(links[5].getAttribute('href')).toBe('/profile');
  });

  it('only exposes organizer management to organizers and preserves logout', async () => {
    user.next({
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

    user.next({ ...user.value!, role: 'Attendee' });
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('a[href="/my-events"]')
    ).toBeNull();

    fixture.componentInstance.onLogout();

    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/login');
  });
});
