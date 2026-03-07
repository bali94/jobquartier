import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService } from '../../../core/services/notification.service';
import { Notification } from '../../../core/models/notification.model';
import { Subscription, filter, timer } from 'rxjs';

@Component({
  selector: 'app-notification',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './notification.component.html',
  styleUrl: './notification.component.css'
})
export class NotificationComponent implements OnInit, OnDestroy {
  currentNotification: Notification | null = null;
  private notificationSubscription!: Subscription;
  private timerSubscription!: Subscription;

  constructor(private notificationService: NotificationService) { }

  ngOnInit(): void {
    this.notificationSubscription = this.notificationService.getNotifications().subscribe(notification => {
      this.currentNotification = notification;
      // Auto-hide after a duration
      this.timerSubscription = timer(notification.duration).subscribe(() => {
        this.clearNotification();
      });
    });
  }

  ngOnDestroy(): void {
    this.notificationSubscription?.unsubscribe();
    this.timerSubscription?.unsubscribe();
  }

  clearNotification(): void {
    this.currentNotification = null;
    this.timerSubscription?.unsubscribe();
  }

  getNotificationClasses(): { [key: string]: boolean } {
    if (!this.currentNotification) {
      return {};
    }
    return {
      'notification-container': true,
      'notification-success': this.currentNotification.type === 'success',
      'notification-error': this.currentNotification.type === 'error',
      'notification-info': this.currentNotification.type === 'info',
      'notification-warning': this.currentNotification.type === 'warning'
    };
  }
}
