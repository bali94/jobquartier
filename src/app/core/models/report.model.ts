import { Timestamp } from '@angular/fire/firestore';

export type ReportType = 'offer' | 'user';
export type ReportReason = 'scam' | 'inappropriate_content' | 'spam' | 'other';
export type ReportStatus = 'PENDING' | 'REVIEWED' | 'RESOLVED' | 'REJECTED';

export interface Report {
  id?: string; // Optional, will be Firestore document ID
  reporterUserId: string; // ID of the user submitting the report
  reportType: ReportType;
  reportedOfferId?: string; // ID of the offer being reported (if reportType is 'offer')
  reportedUserId?: string; // ID of the user being reported (if reportType is 'user')
  reason: ReportReason;
  message?: string; // Optional detailed message from reporter
  status: ReportStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
