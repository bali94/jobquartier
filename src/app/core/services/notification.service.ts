import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { Notification, NotificationType } from '../models/notification.model';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private notificationSubject: Subject<Notification> = new Subject<Notification>();
  private defaultDuration: number = 3000; // 3 seconds

  constructor() { }

  /**
   * Returns an observable that components can subscribe to for new notifications.
   */
  getNotifications(): Observable<Notification> {
    return this.notificationSubject.asObservable();
  }

  /**
   * Shows a success notification.
   * @param message The message to display.
   * @param duration Optional duration in milliseconds.
   */
  success(message: string, duration?: number): void {
    this.showNotification(message, 'success', duration);
  }

  /**
   * Shows an error notification.
   * @param message The message to display.
   * @param duration Optional duration in milliseconds.
   */
  error(message: string, duration?: number): void {
    this.showNotification(message, 'error', duration);
  }

  /**
   * Shows an info notification.
   * @param message The message to display.
   * @param duration Optional duration in milliseconds.
   */
  info(message: string, duration?: number): void {
    this.showNotification(message, 'info', duration);
  }

  /**
   * Shows a warning notification.
   * @param message The message to display.
   * @param duration Optional duration in milliseconds.
   */
  warning(message: string, duration?: number): void {
    this.showNotification(message, 'warning', duration);
  }

  /**
   * Publishes a new notification.
   * @param message The message to display.
   * @param type The type of notification (success, error, info, warning).
   * @param duration Optional duration in milliseconds.
   */
  private showNotification(message: string, type: NotificationType, duration?: number): void {
    const notification: Notification = {
      message,
      type,
      duration: duration || this.defaultDuration
    };
    this.notificationSubject.next(notification);
  }
}
