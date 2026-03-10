import { Injectable } from '@angular/core';
import { Storage, ref, uploadBytes, getDownloadURL } from '@angular/fire/storage';

@Injectable({
  providedIn: 'root'
})
export class ImageUploadService {

  constructor(private storage: Storage) { }

  /**
   * Uploads a file to Firebase Storage and returns its download URL.
   * @param file The File object to upload.
   * @param path The path in Firebase Storage (e.g., 'offers/image.jpg', 'profile_images/user123.png').
   * @returns A Promise that resolves with the download URL of the uploaded image.
   */
  async uploadImage(file: File, path: string): Promise<string> {
    const storageRef = ref(this.storage, path);
    const uploadResult = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(uploadResult.ref);
    return downloadURL;
  }
}
