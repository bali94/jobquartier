import { Component, OnInit, OnDestroy } from '@angular/core'; // Import OnInit, OnDestroy
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink } from '@angular/router';
import { NotificationComponent } from './shared/components/notification/notification.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { AuthService } from './core/services/auth.service'; // Import AuthService
import { UserNotificationService } from './core/services/user-notification.service'; // Import UserNotificationService
import { Observable, Subscription, of } from 'rxjs'; // Import Observable, Subscription, of
import { switchMap } from 'rxjs/operators'; // Import switchMap

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NotificationComponent, RouterLink, FooterComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit, OnDestroy { // Implement OnInit, OnDestroy
  title = 'JobQuartier';
  showMobileMenu = false;
  unreadNotificationCount$: Observable<number> = of(0) ; // Initialize with 0
  isLoggedIn: boolean = false; // New property to track login status
  private authSubscription: Subscription | null = null;
  private currentUserSubscription: Subscription | null = null; // New subscription for currentUser

  constructor(
    private authService: AuthService, // Inject AuthService
    private userNotificationService: UserNotificationService // Inject UserNotificationService
  ) { }

  ngOnInit(): void {
    this.currentUserSubscription = this.authService.currentUser.subscribe(user => {
      this.isLoggedIn = !!user; // Set isLoggedIn based on user presence
      if (user) {
        this.authSubscription = this.authService.currentUser.pipe(
          switchMap(loggedInUser => {
            if (loggedInUser) {
              return this.userNotificationService.getUnreadNotificationsCount(loggedInUser.uid);
            }
            return of(0);
          })
        ).subscribe(count => {
          this.unreadNotificationCount$ = of(count); // Update the observable
        });
      } else {
        this.unreadNotificationCount$ = of(0); // Reset count if not logged in
        this.authSubscription?.unsubscribe(); // Unsubscribe from old notification stream
      }
    });
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
    this.currentUserSubscription?.unsubscribe(); // Unsubscribe from currentUser subscription
  }

  toggleMobileMenu(): void {
    this.showMobileMenu = !this.showMobileMenu;
  }

  closeMobileMenu(): void {
    if (this.showMobileMenu) {
      this.showMobileMenu = false;
    }
  }
}

