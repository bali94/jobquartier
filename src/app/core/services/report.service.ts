import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, addDoc, updateDoc, query, where, Timestamp } from '@angular/fire/firestore';
import { Observable, from } from 'rxjs';
import { map } from 'rxjs/operators';
import { Report, ReportStatus } from '../models/report.model';

@Injectable({
  providedIn: 'root'
})
export class ReportService {

  private reportsCollection = collection(this.firestore, 'reports');

  constructor(private firestore: Firestore) { }

  /**
   * Creates a new report in Firestore.
   * @param reporterUserId ID of the user submitting the report.
   * @param reportType Type of report (offer or user).
   * @param reason Reason for the report.
   * @param reportedOfferId ID of the offer being reported (optional).
   * @param reportedUserId ID of the user being reported (optional).
   * @param message Optional detailed message from reporter.
   * @returns An Observable of the created Report object including its ID.
   */
  createReport(
    reporterUserId: string,
    reportType: 'offer' | 'user',
    reason: 'scam' | 'inappropriate_content' | 'spam' | 'other',
    reportedOfferId?: string,
    message?: string
  ): Observable<Report> {
    const newReport: Omit<Report, 'id'> = { // Use Omit to remove 'id' from the final object
      reporterUserId,
      reportType,
      reason,
      reportedOfferId,
      message,
      status: 'PENDING', // All new reports are pending by default
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };
    debugger
    return from(addDoc(this.reportsCollection, newReport)).pipe(
      map((docRef) => {
        return { ...newReport, id: docRef.id } as Report;
      })
    );
  }

  /**
   * Gets all reports with a specific status (e.g., PENDING for admin review).
   * @param status The status of reports to retrieve.
   * @returns An Observable of an array of Reports.
   */
  getReportsByStatus(status: ReportStatus): Observable<Report[]> {
    const q = query(this.reportsCollection, where('status', '==', status), where('reportType', '==', 'offer')); // Filtering only offers for now
    return collectionData(q, { idField: 'id' }) as Observable<Report[]>;
  }

  /**
   * Updates the status of an existing report.
   * @param reportId The ID of the report to update.
   * @param status The new status for the report.
   * @returns A Promise that resolves when the update is complete.
   */
  updateReportStatus(reportId: string, status: ReportStatus): Promise<void> {
    const reportDoc = doc(this.firestore, `reports/${reportId}`);
    return updateDoc(reportDoc, { status: status, updatedAt: Timestamp.now() });
  }

  /**
   * Retrieves reports associated with a specific reported offer ID.
   * @param reportedOfferId The ID of the reported offer.
   * @returns An Observable of an array of Reports.
   */
  getReportsForOffer(reportedOfferId: string): Observable<Report[]> {
    const q = query(this.reportsCollection, where('reportedOfferId', '==', reportedOfferId));
    return collectionData(q, { idField: 'id' }) as Observable<Report[]>;
  }

  /**
   * Retrieves reports associated with a specific reported user ID.
   * @param reportedUserId The ID of the reported user.
   * @returns An Observable of an array of Reports.
   */
  getReportsForUser(reportedUserId: string): Observable<Report[]> {
    const q = query(this.reportsCollection, where('reportedUserId', '==', reportedUserId));
    return collectionData(q, { idField: 'id' }) as Observable<Report[]>;
  }
}
