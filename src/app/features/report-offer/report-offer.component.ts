import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ReportService } from '../../core/services/report.service';
import { NotificationService } from '../../core/services/notification.service';
import { Subscription } from 'rxjs';
import { User as FirebaseUser } from '@angular/fire/auth';
import { ReportReason } from '../../core/models/report.model';
import { ReplaceUnderscorePipe } from '../../shared/pipes/replace-underscore.pipe'; // Import the custom pipe

@Component({
  selector: 'app-report-offer',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ReplaceUnderscorePipe, RouterLink], // Add the custom pipe here
  templateUrl: './report-offer.component.html',
  styleUrl: './report-offer.component.css'
})
export class ReportOfferComponent implements OnInit, OnDestroy {
  reportForm!: FormGroup;
  offerId!: string;
  offerTitle: string = ''; // To display in the form
  currentUser: FirebaseUser | null = null;
  reportReasons: ReportReason[] = ['scam', 'inappropriate_content', 'spam', 'other'];

  private authSubscription!: Subscription;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private reportService: ReportService,
    private notificationService: NotificationService
  ) { }

  ngOnInit(): void {
    this.offerId = this.route.snapshot.paramMap.get('offerId')!;
    this.offerTitle = this.route.snapshot.queryParamMap.get('offerTitle') || 'cette offre'; // Get offerTitle from query params

    this.authSubscription = this.authService.currentUser.subscribe(user => {
      this.currentUser = user;
      if (!user) {
        this.notificationService.warning('Vous devez être connecté pour signaler une offre.');
        this.router.navigate(['/login']); // Redirect to login if not logged in
      }
    });

    this.reportForm = this.fb.group({
      reason: ['', Validators.required],
      message: [''] // Optional
    });
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
  }

  async onSubmit(): Promise<void> {
    if (!this.offerId) {
      this.notificationService.error('L\'ID de l\'offre est manquant. Impossible de signaler.');
      return;
    }
    if (!this.currentUser) {
      this.notificationService.error('Vous devez être connecté pour signaler une offre.');
      this.router.navigate(['/login']);
      return;
    }

    if (this.reportForm.valid) {
      const formValue = this.reportForm.value;
   

      try {
        this.reportService.createReport(
          this.currentUser.uid,
          'offer', // reportType
          formValue.reason,
          this.offerId, // reportedOfferId
          formValue.message
        ).subscribe({
          next: (report) => {
            this.notificationService.success(`L'offre "${this.offerTitle}" a été signalée avec succès ! Nous l'examinerons sous peu.`);
            console.log('Offre signalée :', report);
            this.reportForm.reset();
            this.router.navigate(['/offers', this.offerId]); // Navigate back to offer details
          },
          error: (error) => {
            console.error('Erreur lors du signalement de l\'offre :', error);
            this.notificationService.error('Échec du signalement de l\'offre. Veuillez réessayer.');
          }
        });
      } catch (error) {
        console.error('Erreur lors du signalement de l\'offre :', error);
        this.notificationService.error('Échec du signalement de l\'offre. Veuillez réessayer.');
      }
    } else {
      this.notificationService.warning('Veuillez sélectionner une raison pour le signalement.');
      this.reportForm.markAllAsTouched();
    }
  }
}
