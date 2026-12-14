
import { Routes } from '@angular/router';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { Profile } from './features/profile/profile';
import { authGuard } from './core/guard/auth.guard';
import { organizerGuard } from './core/guard/organizer.guard';
import { EventDiscovery } from './features/events/event-discovery/event-discovery';
import { EventDetail } from './features/events/event-detail/event-detail';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'events',
    pathMatch: 'full'
  },
  {
    path: 'login',
    component: Login
  },
  {
    path: 'register',
    component: Register
  },
  {
    path: 'profile',
    component: Profile,
    canActivate: [authGuard]
  },
  {
    path: 'my-events',
    loadComponent: () => import('./features/events/my-events').then(module => module.MyEvents),
    canActivate: [organizerGuard]
  },
  {
    path: 'events',
    component: EventDiscovery
  },
  {
    path: 'events/:id',
    component: EventDetail
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];
