import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { map, switchMap, take } from 'rxjs/operators';
import { Observable, of } from 'rxjs'; // Import of

export const adminGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.currentUser.pipe(
    take(1), // Take only the first emission and complete
    switchMap(user => {
      if (user) {
        // User is logged in, now check their profile for admin status
        return authService.getUserProfile(user.uid).pipe(
          take(1), // Take only the first emission and complete
          map(profile => {
            if (profile?.isAdmin) {
              return true; // User is admin, allow access
            } else {
              // User is logged in but not admin, redirect to dashboard
              router.navigate(['/dashboard']);
              return false;
            }
          })
        );
      } else {
        // User is not logged in, redirect to login page
        router.navigate(['/login']);
        return of(false); // Return an observable of false
      }
    })
  );
};
