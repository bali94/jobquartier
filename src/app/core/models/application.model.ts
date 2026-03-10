import { Timestamp } from '@angular/fire/firestore';

export type ApplicationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export interface Application {
  id?: string; // Optional, will be Firestore document ID
  offerId: string;
  applicantUserId?: string; // Optional: userId if applying with an account
  name: string; // Applicant's name
  phone: string; // Applicant's phone number
  message?: string; // Optional message from applicant
  status: ApplicationStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  proposedPrice?: number; // New property for a proposed price by the applicant
  offerTitle?:string
}
