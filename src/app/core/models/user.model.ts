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
}
