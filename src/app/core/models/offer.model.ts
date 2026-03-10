import { Timestamp } from '@angular/fire/firestore';

export type PaymentType = 'hour' | 'day' | 'fixed'; // Added 'fixed' for flexibility

export type OfferStatus = 'PENDING_ADMIN_APPROVAL' | 'ACTIVE' | 'REJECTED_BY_ADMIN' | 'ASSIGNED' | 'COMPLETED';

export interface Offer {
  id?: string; // Optional, will be Firestore document ID
  userId: string;
  title: string;
  description: string;
  category: string;
  city: string;
  commune: string;
  address?: string; // Optional
  jobDate: Timestamp; // Using Firestore Timestamp
  startTime: string; // e.g., "09:00"
  endTime: string;   // e.g., "17:00"
  paymentType: PaymentType;
  price: number;
  workersNeeded: number;
  contactPhone: string;
  status: OfferStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  isUrgent?: boolean; // New property to indicate if the offer is urgent
  isRecurring?: boolean;
  recurrencePattern?: 'daily' | 'weekly' | 'monthly'; // Custom pattern can be more complex
  recurrenceEndDate?: Timestamp | null;
  daysOfWeek?: number[]; // [0, 1, ..., 6] for Sunday to Saturday
  imageUrl?: string| null; // New property for offer image URL
}
