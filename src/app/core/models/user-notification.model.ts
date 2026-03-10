import { Timestamp } from '@angular/fire/firestore';

export interface UserNotification {
  id?: string;
  userId: string;
  message: string;
  link?: string; // Optional link within the app
  read: boolean;
  createdAt: Timestamp;
}
