import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, TitleCasePipe, CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OfferService } from '../../core/services/offer.service';
import { AuthService } from '../../core/services/auth.service';
import { ApplicationService } from '../../core/services/application.service';
import { NotificationService } from '../../core/services/notification.service'; // Import NotificationService
import { Offer } from '../../core/models/offer.model';
import { Application } from '../../core/models/application.model';
import { Observable, Subscription, combineLatest, of } from 'rxjs';
import { switchMap, filter, take } from 'rxjs/operators';
import { User as FirebaseUser } from '@angular/fire/auth';

@Component({
  selector: 'app-offer-details',
  standalone: true,
  imports: [CommonModule, TitleCasePipe, CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './offer-details.component.html',
  styleUrl: './offer-details.component.css'
})
export class OfferDetailsComponent implements OnInit, OnDestroy {
  offer$!: Observable<Offer | undefined>;
  applications$: Observable<Application[]> = of([]);
  isOfferOwner: boolean = false;
  currentUserId: string | null = null;

  private authSubscription!: Subscription;
  private offerSubscription!: Subscription;

  constructor(
    private route: ActivatedRoute,
    private offerService: OfferService,
    private authService: AuthService,
    private applicationService: ApplicationService,
    private notificationService: NotificationService // Inject NotificationService
  ) { }

  ngOnInit(): void {
    this.offerSubscription = combineLatest([
      this.route.paramMap.pipe(switchMap(params => {
        const offerId = params.get('id');
        if (offerId) {
          return this.offerService.getOfferById(offerId);
        }
        return of(undefined);
      })),
      this.authService.currentUser.pipe(take(1))
    ]).subscribe(([offer, user]) => {
      if (offer && user) {
        this.currentUserId = user.uid;
        this.isOfferOwner = (offer.userId === user.uid);
        if (this.isOfferOwner) {
          this.applications$ = this.applicationService.getApplicationsForOffer(offer.id!);
        }
      } else if (!user) {
        this.isOfferOwner = false;
        this.currentUserId = null;
      }
    });

    this.offer$ = this.route.paramMap.pipe(
      switchMap(params => {
        const offerId = params.get('id');
        if (offerId) {
          return this.offerService.getOfferById(offerId);
        }
        return of(undefined);
      })
    );
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
    this.offerSubscription?.unsubscribe();
  }

  async acceptApplication(offerId: string, applicationId: string, applicantName: string): Promise<void> {
    try {
      await this.applicationService.updateApplicationStatus(applicationId, 'ACCEPTED');
      await this.offerService.updateOffer(offerId, { status: 'ASSIGNED' });
      this.notificationService.success(`Application from ${applicantName} accepted! Offer assigned.`);
      console.log('Application accepted and offer assigned!');
      // Optionally refresh applications list or show a message
    } catch (error) {
      this.notificationService.error(`Failed to accept application from ${applicantName}.`);
      console.error('Error accepting application:', error);
    }
  }

  async rejectApplication(applicationId: string, applicantName: string): Promise<void> {
    try {
      await this.applicationService.updateApplicationStatus(applicationId, 'REJECTED');
      this.notificationService.info(`Application from ${applicantName} rejected.`);
      console.log('Application rejected!');
    } catch (error) {
      this.notificationService.error(`Failed to reject application from ${applicantName}.`);
      console.error('Error rejecting application:', error);
    }
  }
}

