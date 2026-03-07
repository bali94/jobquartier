import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ApplicationService } from '../../core/services/application.service';
import { NotificationService } from '../../core/services/notification.service'; // Import NotificationService
import { Subscription } from 'rxjs';
import { User as FirebaseUser } from '@angular/fire/auth';
import { Application } from '../../core/models/application.model';

@Component({
  selector: 'app-apply',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './apply.component.html',
  styleUrl: './apply.component.css'
})
export class ApplyComponent implements OnInit, OnDestroy {
  applyForm!: FormGroup;
  offerId!: string;
  currentUser: FirebaseUser | null = null;
  applicantProfile: any | null = null;
  // Removed errorMessage and successMessage, using NotificationService instead

  private authSubscription!: Subscription;
  private userProfileSubscription!: Subscription;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private applicationService: ApplicationService,
    private notificationService: NotificationService // Inject NotificationService
  ) { }

  ngOnInit(): void {
    this.offerId = this.route.snapshot.paramMap.get('offerId')!;

    this.authSubscription = this.authService.currentUser.subscribe(user => {
      this.currentUser = user;
      if (user) {
        this.userProfileSubscription = this.authService.getUserProfile(user.uid).subscribe(profile => {
          this.applicantProfile = profile;
          this.initForm(profile);
        });
      } else {
        this.applicantProfile = null;
        this.initForm(null);
      }
    });
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
    this.userProfileSubscription?.unsubscribe();
  }

  initForm(profile: any | null): void {
    const name = profile?.name || '';
    const phone = profile?.phone || '';

    this.applyForm = this.fb.group({
      name: [name, Validators.required],
      phone: [phone, Validators.required],
      message: ['']
    });
  }

  async onSubmit(): Promise<void> {
    // this.errorMessage = null; // Removed
    // this.successMessage = null; // Removed

    if (!this.offerId) {
      this.notificationService.error('Offer ID is missing. Cannot apply.');
      return;
    }

    if (this.applyForm.valid) {
      const formValue = this.applyForm.value;
      const applicationData: Omit<Application, 'id' | 'createdAt' | 'updatedAt' | 'status'> = {
        offerId: this.offerId,
        applicantUserId: this.currentUser?.uid || undefined,
        name: formValue.name,
        phone: formValue.phone,
        message: formValue.message,
      };

      try {
        this.applicationService.createApplication(applicationData, 'PENDING').subscribe({
          next: (app) => {
            this.notificationService.success('Your application has been submitted successfully!');
            console.log('Application submitted:', app);
            this.applyForm.reset();
            this.router.navigate(['/offers', this.offerId]);
          },
          error: (error) => {
            console.error('Error submitting application:', error);
            this.notificationService.error('Failed to submit application. Please try again.');
          }
        });
      } catch (error) {
        console.error('Error submitting application:', error);
        this.notificationService.error('Failed to submit application. Please try again.');
      }
    } else {
      this.notificationService.warning('Please fill out all required fields.');
      this.applyForm.markAllAsTouched();
    }
  }
}
