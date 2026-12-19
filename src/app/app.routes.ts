import { Routes } from '@angular/router';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { Profile } from './features/profile/profile';
import { authGuard } from './core/guard/auth.guard';
import { organizerGuard } from './core/guard/organizer.guard';
import { EventDiscovery } from './features/events/event-discovery/event-discovery';
import { EventDetail } from './features/events/event-detail/event-detail';
import { bookingGuard } from './core/guard/booking.guard';
import { Reviews } from './features/reviews/reviews';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'events',
    pathMatch: 'full',
  },
  {
    path: 'login',
    component: Login,
  },
  {
    path: 'register',
    component: Register,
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
    path: 'events',
    component: EventDiscovery,
  },
  {
    path: 'events/:id/book',
    loadComponent: () =>
      import('./features/bookings/ticket-registration').then((module) => module.TicketRegistration),
    canActivate: [bookingGuard],
    runGuardsAndResolvers: 'paramsOrQueryParamsChange',
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard').then((module) => module.Dashboard),
    canActivate: [bookingGuard],
    runGuardsAndResolvers: 'paramsOrQueryParamsChange',
  },
  {
    path: 'bookings',
    loadComponent: () =>
      import('./features/bookings/my-bookings').then((module) => module.MyBookings),
    canActivate: [bookingGuard],
    runGuardsAndResolvers: 'paramsOrQueryParamsChange',
  },
  {
    path: 'bookings/:id',
    loadComponent: () =>
      import('./features/bookings/booking-confirmation').then(
        (module) => module.BookingConfirmation,
      ),
    canActivate: [bookingGuard],
    runGuardsAndResolvers: 'paramsOrQueryParamsChange',
  },
  {
    path: 'events/:id',
    component: EventDetail,
  },
  {
    path: 'reviews',
    component: Reviews,
    canActivate: [bookingGuard],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
