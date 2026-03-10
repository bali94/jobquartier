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
      message: [''], // Optional
      proposedPrice: [null, [Validators.min(0)]] // New form control for proposed price
    });
    }

    async onSubmit(): Promise<void> {
    // this.errorMessage = null; // Removed
    // this.successMessage = null; // Removed

    if (!this.offerId) {
      this.notificationService.error('L\'ID de l\'offre est manquant. Impossible de postuler.');
      return;
    }

    if (this.applyForm.valid) {
      const formValue = this.applyForm.value;
      const applicationData: Omit<Application, 'id' | 'createdAt' | 'updatedAt' | 'status'> = {
        offerId: this.offerId,
        applicantUserId: this.currentUser?.uid || undefined, // undefined if not logged in
        name: formValue.name,
        phone: formValue.phone,
        message: formValue.message,
        proposedPrice: formValue.proposedPrice // Include proposedPrice in application data
      };

      try {
        this.applicationService.createApplication(applicationData, 'PENDING').subscribe({
          next: (app) => {
            this.notificationService.success('Votre candidature a été soumise avec succès !');
            console.log('Candidature soumise :', app);
            this.applyForm.reset();
            this.router.navigate(['/offers', this.offerId]);
          },
          error: (error) => {
            console.error('Erreur lors de la soumission de la candidature :', error);
            this.notificationService.error('Échec de la soumission de la candidature. Veuillez réessayer.');
          }
        });
      } catch (error) {
        console.error('Erreur lors de la soumission de la candidature :', error);
        this.notificationService.error('Échec de la soumission de la candidature. Veuillez réessayer.');
      }
    } else {
      this.notificationService.warning('Veuillez remplir tous les champs requis.');
      this.applyForm.markAllAsTouched();
    }
  }
}
