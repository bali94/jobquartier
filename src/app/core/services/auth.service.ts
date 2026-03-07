import { Injectable } from '@angular/core';
import { Auth, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signInWithPopup, GoogleAuthProvider, signOut, User as FirebaseUser } from '@angular/fire/auth';
import { Firestore, doc, setDoc, getDoc } from '@angular/fire/firestore';
import { Observable, from, of } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { User } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  constructor(private auth: Auth, private firestore: Firestore) { }

  /**
   * Registers a new user with email and password and creates a user profile in Firestore.
   * @param name User's display name.
   * @param email User's email.
   * @param password User's password.
   * @param phone User's phone number.
   * @returns An Observable of the registered User.
   */
  async register(name: string, email: string, password: string, phone: string): Promise<User | null> {
    try {
      const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
      const firebaseUser = userCredential.user;

      if (firebaseUser) {
        const userProfile: User = {
          uid: firebaseUser.uid,
          email: firebaseUser.email!,
          name: name,
          phone: phone,
          isAdmin: false // Default to false for new registrations
        };
        await this.createUserProfile(userProfile);
        return userProfile;
      }
      return null;
    } catch (error) {
      console.error('Registration failed:', error);
      throw error;
    }
  }

  /**
   * Logs in a user with email and password.
   * @param email User's email.
   * @param password User's password.
   * @returns An Observable of the logged-in FirebaseUser.
   */
  login(email: string, password: string): Observable<FirebaseUser | null> {
    return from(signInWithEmailAndPassword(this.auth, email, password)).pipe(
      switchMap(userCredential => of(userCredential.user))
    );
  }

  /**
   * Logs in a user with Google.
   * @returns An Observable of the logged-in FirebaseUser.
   */
  googleLogin(): Observable<FirebaseUser | null> {
    const provider = new GoogleAuthProvider();
    return from(signInWithPopup(this.auth, provider)).pipe(
      switchMap(async userCredential => {
        const firebaseUser = userCredential.user;
        if (firebaseUser) {
          const userDocRef = doc(this.firestore, `users/${firebaseUser.uid}`);
          const userDocSnap = await getDoc(userDocRef);

          if (!userDocSnap.exists()) {
            // Create profile if it doesn't exist
            const userProfile: User = {
              uid: firebaseUser.uid,
              email: firebaseUser.email!,
              name: firebaseUser.displayName || 'Google User', // Use display name from Google
              phone: firebaseUser.phoneNumber || '', // Phone number might not be available from Google
              photoURL: firebaseUser.photoURL || '',
              isAdmin: false // Default to false for new Google sign-ups
            };
            await this.createUserProfile(userProfile);
          }
        }
        return firebaseUser;
      })
    );
  }

  /**
   * Sends a password reset email to the given email address.
   * @param email The email address to send the reset link to.
   * @returns A Promise that resolves when the email is sent.
   */
  sendPasswordResetEmail(email: string): Promise<void> {
    return sendPasswordResetEmail(this.auth, email);
  }

  /**
   * Logs out the current user.
   * @returns A Promise that resolves when the user is logged out.
   */
  logout(): Promise<void> {
    return signOut(this.auth);
  }

  /**
   * Creates or updates a user's profile in Firestore.
   * @param user The user object to store.
   */
  async createUserProfile(user: User): Promise<void> {
    const userRef = doc(this.firestore, `users/${user.uid}`);
    // Ensure isAdmin is set when creating/updating the profile
    const userDataToStore = { ...user, isAdmin: user.isAdmin ?? false }; // Ensure isAdmin is explicitly set, default to false if undefined
    return setDoc(userRef, userDataToStore, { merge: true }); // Use merge to update if exists, create if not
  }

  /**
   * Updates a user's profile in Firestore.
   * @param uid The user's UID.
   * @param userData The partial user data to update.
   */
  async updateUserProfile(uid: string, userData: Partial<User>): Promise<void> {
    const userRef = doc(this.firestore, `users/${uid}`);
    return setDoc(userRef, userData, { merge: true });
  }

  /**
   * Gets the current authenticated user's profile from Firestore.
   * @param uid The user's UID.
   * @returns An Observable of the User profile.
   */
  getUserProfile(uid: string): Observable<User | null> {
    const userRef = doc(this.firestore, `users/${uid}`);
    return from(getDoc(userRef)).pipe(
      switchMap(docSnap => {
        if (docSnap.exists()) {
          return of(docSnap.data() as User);
        } else {
          return of(null);
        }
      })
    );
  }

  /**
   * Observes the authentication state changes.
   * @returns An Observable of the current FirebaseUser.
   */
  get currentUser(): Observable<FirebaseUser | null> {
    return new Observable(subscriber => {
      this.auth.onAuthStateChanged(user => {
        subscriber.next(user);
      });
    });
  }
}
