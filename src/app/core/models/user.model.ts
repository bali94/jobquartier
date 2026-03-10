export interface User {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  phoneNumber?: string;
  // Add other fields as per your feature.md requirements
  name: string;
  phone: string;
  city?: string;
  commune?: string;
  description?: string;
  isAdmin?: boolean; // New property to identify admin users
  isBlocked?: boolean; // New property to indicate if a user is blocked
  phoneNumberVerified?: boolean; // New property to indicate if the user's phone number has been verified
  profileImageUrl?: string; // New property for user's profile image URL
  workCities?: string[]; // New property for cities where the user is able to work
  aboutMe?: string; // New optional property for user self-description
}
