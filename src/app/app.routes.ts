import { Routes } from '@angular/router';
import { Profile } from './features/profile/profile';
import { authGuard } from './core/guard/auth.guard';
import { organizerGuard } from './core/guard/organizer.guard';
import { EventDiscovery } from './features/events/event-discovery/event-discovery';
import { Reviews } from './features/reviews/reviews';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'events',
    pathMatch: 'full',
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login').then((module) => module.Login),
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register/register').then((module) => module.Register),
  },
  {
    path: 'profile',
    component: Profile,
    canActivate: [authGuard],
  },
  {
    path: 'my-events',
    loadComponent: () => import('./features/events/my-events').then((module) => module.MyEvents),
    canActivate: [organizerGuard],
  },
  {
    path: 'my-events/:id',
    loadComponent: () => import('./features/events/event-sales/event-sales').then((module) => module.EventSales),
    canActivate: [organizerGuard],
  },
  {
    path: 'network',
    loadComponent: () => import('./features/network/network').then((module) => module.Network),
    canActivate: [authGuard],
  },
  {
    path: 'events',
    component: EventDiscovery,
  },
  {
    path: 'events/:id/book',
    loadComponent: () =>
      import('./features/bookings/ticket-registration').then((module) => module.TicketRegistration),
    canActivate: [authGuard],
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard').then((module) => module.Dashboard),
    canActivate: [authGuard],
  },
  {
    path: 'bookings',
    loadComponent: () =>
      import('./features/bookings/my-bookings').then((module) => module.MyBookings),
    canActivate: [authGuard],
  },
  {
    path: 'bookings/:id',
    loadComponent: () =>
      import('./features/bookings/booking-confirmation').then(
        (module) => module.BookingConfirmation,
      ),
    canActivate: [authGuard],
  },
  {
    path: 'events/:id',
    loadComponent: () => import('./features/events/event-detail/event-detail').then((module) => module.EventDetail),
  },
  {
    path: 'reviews',
    component: Reviews,
    canActivate: [authGuard],
  },
  {
    path: '**',
    redirectTo: 'events',
  },
];
