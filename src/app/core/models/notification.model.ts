export type NotificationType = 'success' | 'error' | 'info' | 'warning';

export interface Notification {
  id?: string;
  message: string;
  type: NotificationType;
  duration?: any; // Duration in milliseconds before it auto-hides
}
