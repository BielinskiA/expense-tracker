import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './services/auth.service';

export const authGuard: CanActivateFn = () => {
  return inject(AuthService).token ? true : inject(Router).createUrlTree(['/login']);
};
