import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, docData, addDoc, updateDoc, deleteDoc, query, where, Timestamp, DocumentReference, QueryFieldFilterConstraint, orderBy } from '@angular/fire/firestore';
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
  getOfferById(id: string): Observable<Offer | undefined> {
    const offerDoc = doc(this.firestore, `offers/${id}`);
    return docData(offerDoc, { idField: 'id' }) as Observable<Offer | undefined>;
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
   * Gets offers based on a combination of search terms and filters.
   * Only ACTIVE offers are considered.
   * @param filters An object containing various filter criteria.
   * @returns An Observable of an array of filtered Offers.
   */
  getFilteredOffers(filters: OfferFilter): Observable<Offer[]> {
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
      // For jobDate, you might need more complex range queries if you want to search by date only
      // without time. Firestore `Timestamp` stores date and time.
      // For exact date match, you would need to define start and end of the day.
      const date = new Date(filters.jobDate);
      const startOfDay = Timestamp.fromDate(new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0));
      const endOfDay = Timestamp.fromDate(new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59));
      queryConstraints.push(where('jobDate', '>=', startOfDay));
      queryConstraints.push(where('jobDate', '<=', endOfDay));
    }

    // Apply all collected query constraints
    q = query(q, ...queryConstraints, orderBy('createdAt', 'desc')); // Order by creation date, newest first

    // Text search (searchTerm) is more complex with Firestore directly.
    // For simple startsWith or exact matches on specific fields, you can add more 'where' clauses.
    // For full-text search, a dedicated search service (e.g., Algolia, ElasticSearch) integrated with Cloud Functions is often needed.
    // For now, if searchTerm is present, we will do a client-side filter for simplicity or omit.
    // Let's implement a basic client-side filter for searchTerm after fetching.
    return collectionData(q, { idField: 'id' }).pipe(
      map(docs => { // docs will be of type (DocumentData | (DocumentData & { id: string; }))[]
        const offers = docs as Offer[]; // Explicitly cast to Offer[] here
        if (filters.searchTerm) {
          const searchTermLower = filters.searchTerm.toLowerCase();
          return offers.filter(offer =>
            offer.title.toLowerCase().includes(searchTermLower) ||
            offer.description.toLowerCase().includes(searchTermLower) ||
            offer.category.toLowerCase().includes(searchTermLower)
          );
        }
        return offers;
      })
    );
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
  async seedSampleOffers(userId: string): Promise<void> {
    const sampleOffers: Omit<Offer, 'id' | 'createdAt' | 'updatedAt'>[] = [
      {
        userId: userId,
        title: 'House Cleaning Service',
        description: 'Need a thorough house cleaning for a 3-bedroom apartment. All rooms, kitchen, and bathrooms.',
        category: 'Cleaning',
        city: 'Douala',
        commune: 'Bonaberi',
        address: '123 Main Street',
        jobDate: Timestamp.fromDate(new Date('2026-03-10')),
        startTime: '09:00',
        endTime: '13:00',
        paymentType: 'fixed',
        price: 50000,
        workersNeeded: 1,
        contactPhone: '+237678123456',
        status: 'ACTIVE',
      },
      {
        userId: userId,
        title: 'Garden Maintenance',
        description: 'Regular garden maintenance, including mowing, weeding, and pruning for a small garden.',
        category: 'Gardening',
        city: 'Yaounde',
        commune: 'Bastos',
        jobDate: Timestamp.fromDate(new Date('2026-03-12')),
        startTime: '10:00',
        endTime: '16:00',
        paymentType: 'day',
        price: 25000,
        workersNeeded: 1,
        contactPhone: '+237699123456',
        status: 'ACTIVE',
      },
      {
        userId: userId,
        title: 'Plumbing Repair',
        description: 'Leaky faucet in the kitchen needs urgent repair. Flexible on timing.',
        category: 'Repairs',
        city: 'Douala',
        commune: 'Bonapriso',
        address: '456 Oak Avenue',
        jobDate: Timestamp.fromDate(new Date('2026-03-15')),
        startTime: '14:00',
        endTime: '15:00',
        paymentType: 'hour',
        price: 15000,
        workersNeeded: 1,
        contactPhone: '+237680123456',
        status: 'PENDING_ADMIN_APPROVAL', // This one will not show up until approved
      },
      {
        userId: userId,
        title: 'Babysitter for Evening',
        description: 'Looking for a reliable babysitter for two children (ages 3 and 5) on Saturday evening.',
        category: 'Childcare',
        city: 'Yaounde',
        commune: 'Nlongkak',
        jobDate: Timestamp.fromDate(new Date('2026-03-16')),
        startTime: '19:00',
        endTime: '23:00',
        paymentType: 'hour',
        price: 5000,
        workersNeeded: 1,
        contactPhone: '+237677112233',
        status: 'ACTIVE',
      },
    ];

    for (const offerData of sampleOffers) {
      const offerToCreate: Omit<Offer, 'id' | 'createdAt' | 'updatedAt' | 'status'> = {
        userId: offerData.userId,
        title: offerData.title,
        description: offerData.description,
        category: offerData.category,
        city: offerData.city,
        commune: offerData.commune,
        address: offerData.address,
        jobDate: offerData.jobDate,
        startTime: offerData.startTime,
        endTime: offerData.endTime,
        paymentType: offerData.paymentType,
        price: offerData.price,
        workersNeeded: offerData.workersNeeded,
        contactPhone: offerData.contactPhone,
      };
      // Explicitly set status and timestamps for seeding
      const finalOffer: Omit<Offer, 'id'> = {
        ...offerToCreate,
        status: offerData.status,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };
      await addDoc(this.offersCollection, finalOffer);
    }
    console.log('Sample offers seeded successfully!');
  }
}
