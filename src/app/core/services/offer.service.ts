import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, docData, addDoc, updateDoc, deleteDoc, query, where, Timestamp, DocumentReference, QueryFieldFilterConstraint, orderBy, limit, startAfter, getDocs, QueryDocumentSnapshot } from '@angular/fire/firestore';
import { Observable, from } from 'rxjs';
import { map } from 'rxjs/operators';
import { Offer } from '../models/offer.model';

interface OfferFilter {
  searchTerm?: string;
  city?: string;
  commune?: string;
  category?: string;
  paymentType?: string;
  minPrice?: number;
  maxPrice?: number;
  jobDate?: string; // Expecting 'YYYY-MM-DD'
}

@Injectable({
  providedIn: 'root'
})
export class OfferService {

  private offersCollection = collection(this.firestore, 'offers');

  constructor(private firestore: Firestore) { }

  /**
   * Creates a new job offer in Firestore.
   * @param offer The offer object to create.
   * @param userId The ID of the user creating the offer.
   * @returns An Observable of the created Offer object including its ID.
   */
  createOffer(offer: Omit<Offer, 'id' | 'createdAt' | 'updatedAt' | 'status'>, userId: string): Observable<Offer> {
    const newOffer: Omit<Offer, 'id'> = {
      ...offer,
      userId: userId,
      status: 'PENDING_ADMIN_APPROVAL', // Default status as per feature.md
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };
    return from(addDoc(this.offersCollection, newOffer)).pipe(
      map((docRef) => { // docRef will be DocumentReference<DocumentData>
        return { ...newOffer, id: docRef.id } as Offer;
      })
    );
  }

  /**
   * Gets a single offer by its ID.
   * @param id The ID of the offer.
   * @returns An Observable of the Offer, or null if not found.
   */
  getOfferById(id: string, viewerUserId: string | null, viewerIsAdmin: boolean): Observable<Offer | undefined> {
    const offerDoc = doc(this.firestore, `offers/${id}`);
    return docData(offerDoc, { idField: 'id' }).pipe(
      map(offer => {
        if (offer) {
          const fetchedOffer = offer as Offer;
          const isOwner = viewerUserId === fetchedOffer.userId;

          if (!viewerIsAdmin && !isOwner) {
            // Redact sensitive information
            return { ...fetchedOffer, contactPhone: 'Non disponible' } as Offer;
          }
          return fetchedOffer;
        }
        return undefined;
      })
    );
  }

  /**
   * Gets all offers (e.g., for admin view).
   * @returns An Observable of an array of Offers.
   */
  getAllOffers(): Observable<Offer[]> {
    return collectionData(this.offersCollection, { idField: 'id' }) as Observable<Offer[]>;
  }

  /**
   * Gets offers by a specific user ID.
   * @param userId The ID of the user who created the offers.
   * @returns An Observable of an array of Offers.
   */
  getUserOffers(userId: string): Observable<Offer[]> {
    const userOffersQuery = query(this.offersCollection, where('userId', '==', userId));
    return collectionData(userOffersQuery, { idField: 'id' }) as Observable<Offer[]>;
  }

  /**
   * Gets public (ACTIVE) offers.
   * @returns An Observable of an array of active Offers.
   */
  getPublicOffers(): Observable<Offer[]> {
    const publicOffersQuery = query(this.offersCollection, where('status', '==', 'ACTIVE'), orderBy('createdAt', 'desc'));
    return collectionData(publicOffersQuery, { idField: 'id' }) as Observable<Offer[]>;
  }

  /**
   * Gets offers that are pending admin approval.
   * @returns An Observable of an array of pending Offers.
   */
  getPendingOffers(): Observable<Offer[]> {
    const pendingOffersQuery = query(this.offersCollection, where('status', '==', 'PENDING_ADMIN_APPROVAL'), orderBy('createdAt', 'desc'));
    return collectionData(pendingOffersQuery, { idField: 'id' }) as Observable<Offer[]>;
  }

  /**
   * Gets offers based on a combination of search terms and filters with pagination.
   * Only ACTIVE offers are considered.
   * @param filters An object containing various filter criteria.
   * @param lastVisible The last document from the previous fetch, used for pagination.
   * @param limitCount The maximum number of documents to fetch.
   * @returns A Promise that resolves with an object containing the fetched offers and the last visible document.
   */
  async getFilteredOffers(filters: OfferFilter, lastVisible: QueryDocumentSnapshot | null = null, limitCount: number = 9): Promise<{ offers: Offer[], lastVisible: QueryDocumentSnapshot | null }> {
    let q = query(this.offersCollection, where('status', '==', 'ACTIVE'));
    const queryConstraints: QueryFieldFilterConstraint[] = [];

    if (filters.city) {
      queryConstraints.push(where('city', '==', filters.city));
    }
    if (filters.commune) {
      queryConstraints.push(where('commune', '==', filters.commune));
    }
    if (filters.category) {
      queryConstraints.push(where('category', '==', filters.category));
    }
    if (filters.paymentType) {
      queryConstraints.push(where('paymentType', '==', filters.paymentType));
    }
    if (filters.minPrice !== null && filters.minPrice !== undefined) {
      queryConstraints.push(where('price', '>=', filters.minPrice));
    }
    if (filters.maxPrice !== null && filters.maxPrice !== undefined) {
      queryConstraints.push(where('price', '<=', filters.maxPrice));
    }
    if (filters.jobDate) {
      const date = new Date(filters.jobDate);
      const startOfDay = Timestamp.fromDate(new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0));
      const endOfDay = Timestamp.fromDate(new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59));
      queryConstraints.push(where('jobDate', '>=', startOfDay));
      queryConstraints.push(where('jobDate', '<=', endOfDay));
    }

    // Apply all collected query constraints and ordering
    q = query(q, ...queryConstraints, orderBy('createdAt', 'desc'));

    // Add pagination
    if (lastVisible) {
      q = query(q, startAfter(lastVisible));
    }
    q = query(q, limit(limitCount));

    const querySnapshot = await getDocs(q);
    const offers: Offer[] = [];
    querySnapshot.forEach(doc => {
      // Manually add id to the offer object
      offers.push({ id: doc.id, ...doc.data() } as Offer);
    });

    const newLastVisible = querySnapshot.docs.length > 0 ? querySnapshot.docs[querySnapshot.docs.length - 1] : null;

    // Client-side filtering for searchTerm (if present)
    if (filters.searchTerm) {
      const searchTermLower = filters.searchTerm.toLowerCase();
      const filteredOffers = offers.filter(offer =>
        offer.title.toLowerCase().includes(searchTermLower) ||
        offer.description.toLowerCase().includes(searchTermLower) ||
        offer.category.toLowerCase().includes(searchTermLower)
      );
      return { offers: filteredOffers, lastVisible: newLastVisible };
    }

    return { offers: offers, lastVisible: newLastVisible };
  }

  /**
   * Updates an existing job offer in Firestore.
   * @param offerId The ID of the offer to update.
   * @param data The partial data to update the offer with.
   * @returns A Promise that resolves when the update is complete.
   */
  updateOffer(offerId: string, data: Partial<Offer>): Promise<void> {
    const offerDoc = doc(this.firestore, `offers/${offerId}`);
    return updateDoc(offerDoc, { ...data, updatedAt: Timestamp.now() });
  }

  /**
   * Deletes a job offer from Firestore.
   * @param offerId The ID of the offer to delete.
   * @returns A Promise that resolves when the deletion is complete.
   */
  deleteOffer(offerId: string): Promise<void> {
    const offerDoc = doc(this.firestore, `offers/${offerId}`);
    return deleteDoc(offerDoc);
  }

  /**
   * Seeds the Firestore with sample job offers for testing purposes.
   * This method should only be called once or during development.
   * @param userId The ID of a user to associate with the sample offers.
   */

}
