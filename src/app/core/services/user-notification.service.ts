import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, addDoc, updateDoc, query, where, orderBy, Timestamp } from '@angular/fire/firestore';
import { Observable, from, map } from 'rxjs';
import { UserNotification } from '../models/user-notification.model';

@Injectable({
  providedIn: 'root'
})
export class UserNotificationService {

  constructor(private firestore: Firestore) { }

  /**
   * Creates a new notification for a specific user.
   * Notifications are stored in a sub-collection: `users/{userId}/notifications`.
   * @param userId The ID of the user to send the notification to.
   * @param message The content of the notification message.
   * @param link Optional: An app-internal link related to the notification.
   * @returns An Observable that completes when the notification is added.
   */
  createNotification(userId: string, message: string, link?: string): Observable<string> {
    const notificationsCollection = collection(this.firestore, `users/${userId}/notifications`);
    const newNotification: Omit<UserNotification, 'id'> = {
      userId: userId,
      message: message,
      link: link || undefined, // Firestore doesn't like undefined
      read: false,
      createdAt: Timestamp.now()
    };
    return from(addDoc(notificationsCollection, newNotification)).pipe(
      map(docRef => docRef.id)
    );
  }

  /**
   * Retrieves all notifications for a specific user, ordered by creation date (newest first).
   * @param userId The ID of the user.
   * @returns An Observable of an array of UserNotification objects.
   */
  getNotifications(userId: string): Observable<UserNotification[]> {
    const notificationsCollection = collection(this.firestore, `users/${userId}/notifications`);
    const q = query(notificationsCollection, orderBy('createdAt', 'desc'));
    return collectionData(q, { idField: 'id' }) as Observable<UserNotification[]>;
  }

  /**
   * Marks a specific notification as read.
   * @param userId The ID of the user who owns the notification.
   * @param notificationId The ID of the notification to mark as read.
   * @returns A Promise that resolves when the update is complete.
   */
  markAsRead(userId: string, notificationId: string): Promise<void> {
    const notificationDoc = doc(this.firestore, `users/${userId}/notifications/${notificationId}`);
    return updateDoc(notificationDoc, { read: true });
  }

  /**
   * Retrieves unread notifications count for a specific user.
   * @param userId The ID of the user.
   * @returns An Observable of the number of unread notifications.
   */
  getUnreadNotificationsCount(userId: string): Observable<number> {
    const notificationsCollection = collection(this.firestore, `users/${userId}/notifications`);
    const q = query(notificationsCollection, where('read', '==', false));
    return collectionData(q).pipe(
      map(notifications => notifications.length)
    );
  }
}
