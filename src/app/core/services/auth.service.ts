import { Injectable } from '@angular/core';
import { Auth, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signInWithPopup, GoogleAuthProvider, signOut, User as FirebaseUser, signInWithPhoneNumber, RecaptchaVerifier, ConfirmationResult } from '@angular/fire/auth'; // Import for phone auth
import { Firestore, doc, setDoc, getDoc, collection, collectionData } from '@angular/fire/firestore';
import { Observable, from, of } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { User } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private usersCollection = collection(this.firestore, 'users');
  public recaptchaVerifier!: RecaptchaVerifier; // For phone auth
  public confirmationResult!: ConfirmationResult; // For phone auth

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
          isAdmin: false, // Default to false for new registrations
          isBlocked: false, // Default to false for new registrations
          phoneNumberVerified: false // Default to false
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
              name: firebaseUser.displayName || 'Google User',
              phone: firebaseUser.phoneNumber || '',
              photoURL: firebaseUser.photoURL || '',
              isAdmin: false,
              isBlocked: false,
              phoneNumberVerified: false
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
    // Ensure isAdmin, isBlocked, and phoneNumberVerified are set when creating/updating the profile
    const userDataToStore = {
      ...user,
      isAdmin: user.isAdmin ?? false,
      isBlocked: user.isBlocked ?? false,
      phoneNumberVerified: user.phoneNumberVerified ?? false
    };
    return setDoc(userRef, userDataToStore, { merge: true });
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
   * Initiates phone number verification by sending an SMS code.
   * @param phoneNumber The phone number to verify (e.g., "+1234567890").
   * @param recaptchaContainerId The ID of the reCAPTCHA container element.
   * @returns A Promise that resolves with the ConfirmationResult.
   */
  async sendVerificationCode(phoneNumber: string, recaptchaContainerId: string): Promise<ConfirmationResult> {
    // Ensure reCAPTCHA verifier is initialized only once
    if (!this.recaptchaVerifier) {
      this.recaptchaVerifier = new RecaptchaVerifier(this.auth, recaptchaContainerId, {
        size: 'invisible', // Use invisible reCAPTCHA
        callback: (response: any) => {
          // reCAPTCHA solved, allow signInWithPhoneNumber.
          console.log('reCAPTCHA solved', response);
        },
        'expired-callback': () => {
          // Response expired. Ask user to solve reCAPTCHA again.
          console.warn('reCAPTCHA expired');
        }
      });
    }

    try {
      this.recaptchaVerifier.render(); // Render reCAPTCHA
      const confirmation = await signInWithPhoneNumber(this.auth, phoneNumber, this.recaptchaVerifier);
      this.confirmationResult = confirmation;
      return confirmation;
    } catch (error) {
      console.error('Error sending verification code:', error);
      throw error;
    }
  }

  /**
   * Confirms the phone number verification code.
   * @param verificationCode The code received via SMS.
   * @returns A Promise that resolves with the FirebaseUserCredential.
   */
  async confirmVerificationCode(verificationCode: string): Promise<FirebaseUser> {
    if (!this.confirmationResult) {
      throw new Error('No verification code has been sent. Please send a code first.');
    }
    try {
      const userCredential = await this.confirmationResult.confirm(verificationCode);
      const firebaseUser = userCredential.user;
      if (firebaseUser) {
        // Update Firestore profile to mark phone number as verified
        await this.updateUserProfile(firebaseUser.uid, { phoneNumberVerified: true, phone: firebaseUser.phoneNumber || '' });
      }
      return firebaseUser!;
    } catch (error) {
      console.error('Error confirming verification code:', error);
      throw error;
    }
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
   * Retrieves all user profiles from Firestore.
   * @returns An Observable of an array of User profiles.
   */
  getAllUsers(): Observable<User[]> {
    return collectionData(this.usersCollection, { idField: 'uid' }) as Observable<User[]>;
  }

  /**
   * Updates a user's blocked status in Firestore.
   * @param uid The UID of the user to update.
   * @param isBlocked The new blocked status.
   * @returns A Promise that resolves when the update is complete.
   */
  async updateUserBlockStatus(uid: string, isBlocked: boolean): Promise<void> {
    const userRef = doc(this.firestore, `users/${uid}`);
    return setDoc(userRef, { isBlocked: isBlocked }, { merge: true });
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
