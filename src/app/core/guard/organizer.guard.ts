import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../service/auth.service';

export const organizerGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.loadCurrentUser().pipe(
    map(user => {
      if (!user) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
      return user.role === 'Organizer' || router.createUrlTree(['/profile']);
    })
  );
};
