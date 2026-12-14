
import { Routes } from '@angular/router';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { Profile } from './features/profile/profile';
import { authGuard } from './core/guard/auth.guard';
import { organizerGuard } from './core/guard/organizer.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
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
    path: '**',
    redirectTo: 'login'
  }
];
