import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UserNotificationService } from '../../core/services/user-notification.service';
import { AuthService } from '../../core/services/auth.service';
import { UserNotification } from '../../core/models/user-notification.model';
import { Observable, Subscription, of } from 'rxjs';
import { switchMap } from 'rxjs/operators';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css'
})
export class NotificationsComponent implements OnInit, OnDestroy {
  notifications$: Observable<UserNotification[]> = of([]);
  currentUserId: string | null = null;
  private authSubscription: Subscription | null = null;

  constructor(
    private userNotificationService: UserNotificationService,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.authSubscription = this.authService.currentUser.pipe(
      switchMap(user => {
        if (user) {
          this.currentUserId = user.uid;
          return this.userNotificationService.getNotifications(user.uid);
        }
        this.currentUserId = null;
        return of([]);
      })
    ).subscribe(notifications => {
      this.notifications$ = of(notifications);
    });
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
  }

  async markAsRead(notificationId: string): Promise<void> {
    if (this.currentUserId && notificationId) {
      try {
        await this.userNotificationService.markAsRead(this.currentUserId, notificationId);
        // No need to manually update, the observable stream will push new value
      } catch (error) {
        console.error('Error marking notification as read:', error);
      }
    }
  }
}
