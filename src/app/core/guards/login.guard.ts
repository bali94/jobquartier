import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { map, take } from 'rxjs/operators';
import { Observable } from 'rxjs';

export const loginGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.currentUser.pipe(
    take(1), // Take only the first emission and complete
    map(user => {
      if (user) {
        return true; // User is logged in, allow access
      } else {
        // User is not logged in, redirect to login page
        router.navigate(['/login']);
        return false;
      }
    })
  );
};