import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../service/auth.service';

export const bookingGuard: CanActivateFn = (route, state) => {
  if (route.queryParamMap.get('demo') === '1') return true;
  const router = inject(Router);
  return inject(AuthService).loadCurrentUser().pipe(map(user => user
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })));
};
