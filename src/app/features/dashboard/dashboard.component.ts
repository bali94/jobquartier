import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe, TitleCasePipe } from '@angular/common'; // Import DatePipe and TitleCasePipe
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { OfferService } from '../../core/services/offer.service';
import { ApplicationService } from '../../core/services/application.service'; // Import ApplicationService
import { Router, RouterLink } from '@angular/router';
import { Observable, Subscription, of } from 'rxjs';
import { User as FirebaseUser } from '@angular/fire/auth';
import { User } from '../../core/models/user.model';
import { Offer } from '../../core/models/offer.model'; // Import Offer
import { Application } from '../../core/models/application.model'; // Import Application

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, DatePipe, TitleCasePipe], // Add DatePipe and TitleCasePipe
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit, OnDestroy {
  currentUser: FirebaseUser | null = null;
  userProfile: User | null = null;
  private authSubscription: Subscription | null = null;

  userOffers$!: Observable<Offer[]>; // Observable for offers created by the user
  userApplications$!: Observable<Application[]>; // Observable for applications made by the user

  editMode: boolean = false;
  profileForm: FormGroup;

  constructor(
    private authService: AuthService,
    private offerService: OfferService,
    private applicationService: ApplicationService, // Inject ApplicationService
    public router: Router,
    private fb: FormBuilder
  ) {
    this.profileForm = this.fb.group({
      name: ['', Validators.required],
      phone: ['', Validators.required],
      city: [''],
      commune: [''],
      description: [''],
      photoURL: ['']
    });
  }

  ngOnInit(): void {
    this.authSubscription = this.authService.currentUser.subscribe(user => {
      this.currentUser = user;
      if (user) {
        this.authService.getUserProfile(user.uid).subscribe(profile => {
          this.userProfile = profile;
          this.patchFormWithProfileData();
        });
        // Fetch user's offers and applications
        this.userOffers$ = this.offerService.getUserOffers(user.uid);
        this.userApplications$ = this.applicationService.getApplicationsByUser(user.uid);
      } else {
        this.userProfile = null;
        this.userOffers$ = of([]); // Clear offers if no user
        this.userApplications$ = of([]); // Clear applications if no user
        this.router.navigate(['/login']);
      }
    });
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
  }

  toggleEditMode(): void {
    this.editMode = !this.editMode;
    if (this.editMode) {
      this.patchFormWithProfileData();
    }
  }

  patchFormWithProfileData(): void {
    if (this.userProfile) {
      this.profileForm.patchValue({
        name: this.userProfile.name,
        phone: this.userProfile.phone,
        city: this.userProfile.city || '',
        commune: this.userProfile.commune || '',
        description: this.userProfile.description || '',
        photoURL: this.userProfile.photoURL || ''
      });
    }
  }

  async saveProfile(): Promise<void> {
    if (this.profileForm.valid && this.currentUser) {
      const updatedData: Partial<User> = this.profileForm.value;
      try {
        await this.authService.updateUserProfile(this.currentUser.uid, updatedData);
        this.editMode = false;
        console.log('Profile updated successfully!');
      } catch (error) {
        console.error('Failed to update profile:', error);
      }
    }
  }

  async seedOffers(): Promise<void> {
    if (this.currentUser) {
      try {
        await this.offerService.seedSampleOffers(this.currentUser.uid);
        console.log('Sample offers seeded successfully from Dashboard!');
      } catch (error) {
        console.error('Error seeding offers:', error);
      }
    } else {
      console.warn('Cannot seed offers: No user logged in.');
    }
  }

  async logout(): Promise<void> {
    try {
      await this.authService.logout();
      this.router.navigate(['/login']);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  }
}
