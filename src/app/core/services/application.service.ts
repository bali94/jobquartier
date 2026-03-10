import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, docData, addDoc, updateDoc, query, where, Timestamp, deleteDoc } from '@angular/fire/firestore';
import { Observable, from } from 'rxjs';
import { map } from 'rxjs/operators';
import { Application } from '../models/application.model';

@Injectable({
  providedIn: 'root'
})
export class ApplicationService {

  private applicationsCollection = collection(this.firestore, 'applications');

  constructor(private firestore: Firestore) { }

  /**
   * Creates a new job application in Firestore.
   * @param application The application object to create.
   * @returns An Observable of the created Application object including its ID.
   */
  createApplication(application: Omit<Application, 'id' | 'createdAt' | 'updatedAt' | 'status'>, initialStatus: 'PENDING'): Observable<Application> {
    const newApplication: Omit<Application, 'id'> = {
      ...application,
      status: initialStatus,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };
    return from(addDoc(this.applicationsCollection, newApplication)).pipe(
      map((docRef) => {
        return { ...newApplication, id: docRef.id } as Application;
      })
    );
  }

  /**
   * Gets a single application by its ID.
   * @param id The ID of the application.
   * @returns An Observable of the Application, or undefined if not found.
   */
  getApplicationById(id: string): Observable<Application | undefined> {
    const applicationDoc = doc(this.firestore, `applications/${id}`);
    return docData(applicationDoc, { idField: 'id' }) as Observable<Application | undefined>;
  }

  /**
   * Gets all applications for a specific offer.
   * @param offerId The ID of the offer.
   * @returns An Observable of an array of Applications.
   */
  getApplicationsForOffer(offerId: string): Observable<Application[]> {
    const offerApplicationsQuery = query(this.applicationsCollection, where('offerId', '==', offerId));
    return collectionData(offerApplicationsQuery, { idField: 'id' }) as Observable<Application[]>;
  }

  /**
   * Gets all applications made by a specific user.
   * @param userId The ID of the applicant user.
   * @returns An Observable of an array of Applications.
   */
  getApplicationsByUser(userId: string): Observable<Application[]> {
    const userApplicationsQuery = query(this.applicationsCollection, where('applicantUserId', '==', userId));
    return collectionData(userApplicationsQuery, { idField: 'id' }) as Observable<Application[]>;
  }

  /**
   * Updates the status of an existing job application.
   * @param applicationId The ID of the application to update.
   * @param status The new status for the application.
   * @returns A Promise that resolves when the update is complete.
   */
  updateApplicationStatus(applicationId: string, status: 'ACCEPTED' | 'REJECTED'): Promise<void> {
    const applicationDoc = doc(this.firestore, `applications/${applicationId}`);
    return updateDoc(applicationDoc, { status: status, updatedAt: Timestamp.now() });
  }

  /**
   * Deletes a job application from Firestore.
   * @param applicationId The ID of the application to delete.
   * @returns A Promise that resolves when the deletion is complete.
   */
  deleteApplication(applicationId: string): Promise<void> {
    const applicationDoc = doc(this.firestore, `applications/${applicationId}`);
    return deleteDoc(applicationDoc);
  }
}
