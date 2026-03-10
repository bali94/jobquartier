import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, TitleCasePipe, CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OfferService } from '../../core/services/offer.service';
import { AuthService } from '../../core/services/auth.service';
import { ApplicationService } from '../../core/services/application.service';
import { NotificationService } from '../../core/services/notification.service';
import { UserNotificationService } from '../../core/services/user-notification.service'; // Import UserNotificationService
import { Offer } from '../../core/models/offer.model';
import { Application } from '../../core/models/application.model';
import { User } from '../../core/models/user.model'; // Import User model
import { Observable, Subscription, combineLatest, of, forkJoin } from 'rxjs'; // Import forkJoin
import { switchMap, filter, take, map, tap } from 'rxjs/operators'; // Import map, tap
import { JoinDaysOfWeekPipe } from '../../shared/pipes/join-days-of-week.pipe';
import { TranslateEnumPipe } from '../../shared/pipes/translate-enum.pipe'; // Import TranslateEnumPipe

interface ApplicationWithUser extends Application {
  applicantProfileImageUrl?: string;
  applicantAboutMe?: string;      // New
  applicantName?: string;         // New
  applicantPhoneNumber?: string;  // New
  applicantEmail?: string;        // New
}

interface SelectedApplicantProfile {
  profile: User;
  application: ApplicationWithUser;
  offer: Offer; // Add the offer object here
}

@Component({
  selector: 'app-offer-details',
  standalone: true,
  imports: [CommonModule, TitleCasePipe, CurrencyPipe, DatePipe, RouterLink, JoinDaysOfWeekPipe, TranslateEnumPipe],
  templateUrl: './offer-details.component.html',
  styleUrl: './offer-details.component.css'
})
export class OfferDetailsComponent implements OnInit, OnDestroy {
  offer$!: Observable<Offer | undefined>;
  applications$: Observable<ApplicationWithUser[]> = of([]);
  isOfferOwner: boolean = false;
  isAdmin: boolean = false; // New property to track admin status
  currentUserId: string | null = null;
  offerDurationHours: number | null = null; // New property for offer duration

  selectedApplicantProfile: SelectedApplicantProfile | null = null; // To hold full applicant profile
  showProfileModal: boolean = false; // Control modal visibility

  private authSubscription!: Subscription;
  private offerSubscription!: Subscription;

  constructor(
    private route: ActivatedRoute,
    private offerService: OfferService,
    private authService: AuthService,
    private applicationService: ApplicationService,
    private notificationService: NotificationService,
    private userNotificationService: UserNotificationService
  ) { }

  private calculateDuration(startTime: string, endTime: string): number {
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);

    const startDate = new Date();
    startDate.setHours(startHour, startMinute, 0, 0);

    const endDate = new Date();
    endDate.setHours(endHour, endMinute, 0, 0);

    // Handle overnight offers (endTime is on the next day)
    if (endDate < startDate) {
      endDate.setDate(endDate.getDate() + 1);
    }

    const durationMs = endDate.getTime() - startDate.getTime();
    return durationMs / (1000 * 60 * 60); // Convert milliseconds to hours
  }

  ngOnInit(): void {
    // Combine observables for viewer information
    const viewerInfo$ = combineLatest([
      this.authService.currentUser.pipe(filter(user => user !== undefined)), // Ensure user is not undefined initially
      this.authService.currentUser.pipe(
        switchMap(user => user ? this.authService.getUserProfile(user.uid) : of(null))
      )
    ]).pipe(
      map(([firebaseUser, userProfile]) => ({
        userId: firebaseUser?.uid || null,
        isAdmin: userProfile?.isAdmin || false
      }))
    );

    // Subscribe to viewerInfo$ to set currentUserId and isAdmin for the component
    viewerInfo$.subscribe(info => {
      this.currentUserId = info.userId;
      this.isAdmin = info.isAdmin;
    });

    this.offer$ = combineLatest([
      this.route.paramMap.pipe(map(params => params.get('id'))),
      viewerInfo$ // Use the combined viewer information
    ]).pipe(
      filter(([offerId, viewerInfo]) => !!offerId), // Ensure offerId exists
      switchMap(([offerId, viewerInfo]) => {
        return this.offerService.getOfferById(offerId!, viewerInfo.userId, viewerInfo.isAdmin);
      }),
      tap((offer: Offer | undefined) => {
        // Set isOfferOwner after the offer is fetched and viewerInfo is available
        this.isOfferOwner = (offer?.userId === this.currentUserId);

        // Calculate offer duration
        if (offer?.startTime && offer?.endTime) {
          this.offerDurationHours = this.calculateDuration(offer.startTime, offer.endTime);
        } else {
          this.offerDurationHours = null;
        }

        // Process applications if the current user is the owner
        if (this.isOfferOwner && offer?.id) {
          this.applications$ = this.applicationService.getApplicationsForOffer(offer.id).pipe(
            switchMap(applications => {
              if (applications.length > 0) {
                const userProfileRequests = applications.map(app =>
                  app.applicantUserId ? this.authService.getUserProfile(app.applicantUserId).pipe(take(1)) : of(null)
                );
                return forkJoin(userProfileRequests).pipe(
                  map(userProfiles => {
                    return applications.map((app, index) => {
                      const userProfile = userProfiles[index];
                      return {
                        ...app,
                        applicantProfileImageUrl: userProfile?.profileImageUrl,
                        applicantAboutMe: userProfile?.aboutMe,
                        applicantName: userProfile?.name,
                        applicantPhoneNumber: userProfile?.phone,
                        applicantEmail: userProfile?.email
                      } as ApplicationWithUser;
                    });
                  })
                );
              }
              return of([]);
            })
          );
        } else {
          this.applications$ = of([]); // Clear applications if not owner or no offer
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
    this.offerSubscription?.unsubscribe();
  }

  showApplicantProfile(offer: Offer, applicant: ApplicationWithUser): void {
    if (applicant.applicantUserId) {
      this.authService.getUserProfile(applicant.applicantUserId).pipe(take(1)).subscribe(profile => {
        if (profile) {
          this.selectedApplicantProfile = { profile, application: applicant, offer: offer }; // Added offer: offer
          this.showProfileModal = true;
        } else {
          this.notificationService.error('Impossible de charger le profil de l\'applicant.');
        }
      });
    } else {
      this.notificationService.warning('ID applicant non disponible.');
    }
  }

  closeProfileModal(): void {
    this.showProfileModal = false;
    this.selectedApplicantProfile = null;
  }


  async acceptApplication(offerId: string, applicationId: string, applicantName: string): Promise<void> {
    try {
      // 1. Update accepted application status
      await this.applicationService.updateApplicationStatus(applicationId, 'ACCEPTED');
      // 2. Update offer status to ASSIGNED
      await this.offerService.updateOffer(offerId, { status: 'ASSIGNED' });
      this.notificationService.success(`Candidature de ${applicantName} acceptée ! Offre attribuée.`);
      console.log('Candidature acceptée et offre attribuée !');

      // 3. Notify Offer Creator
      const offer = await this.offerService.getOfferById(offerId, this.currentUserId, this.isAdmin).pipe(take(1)).toPromise();
      if (!offer) {
        // Handle case where offer might be undefined (e.g., deleted or error)
        console.error('Offer not found for notification.');
        return;
      }
      if (offer && offer.userId) {
        this.userNotificationService.createNotification(
          offer.userId,
          `Votre offre "${offer.title}" a été attribuée à ${applicantName}.`,
          `/offers/${offerId}`
        ).subscribe();
      }

      // 4. Notify Accepted Applicant
      const acceptedApplication = await this.applicationService.getApplicationById(applicationId).pipe(take(1)).toPromise();
      if (acceptedApplication && acceptedApplication.applicantUserId) {
        this.userNotificationService.createNotification(
          acceptedApplication.applicantUserId,
          `Félicitations ! Votre candidature pour l'offre "${offer?.title}" a été acceptée.`,
          `/offers/${offerId}`
        ).subscribe();
      }

      // 5. Reject and Notify other pending applicants
      const allApplications = await this.applicationService.getApplicationsForOffer(offerId).pipe(take(1)).toPromise();
      if (allApplications) {
        for (const app of allApplications) {
          if (app.id !== applicationId && app.status === 'PENDING' && app.applicantUserId) {
            await this.applicationService.updateApplicationStatus(app.id!, 'REJECTED');
            this.userNotificationService.createNotification(
              app.applicantUserId,
              `Votre candidature pour l'offre "${offer?.title}" a été rejetée.`,
              `/offers/${offerId}`
            ).subscribe();
          }
        }
      }

    } catch (error) {
      this.notificationService.error(`Échec de l'acceptation de la candidature de ${applicantName}.`);
      console.error("Erreur lors de l'acceptation de la candidature :", error);
    }
  }

  async rejectApplication(applicationId: string, applicantName: string): Promise<void> {
    try {
      await this.applicationService.updateApplicationStatus(applicationId, 'REJECTED');
      this.notificationService.info(`Candidature de ${applicantName} rejetée.`);
      console.log('Candidature rejetée !');

      // Notify Offer Creator
      const offerIdFromRoute = this.route.snapshot.paramMap.get('id')!;
      const offer = await this.offerService.getOfferById(offerIdFromRoute, this.currentUserId, this.isAdmin).pipe(take(1)).toPromise();
      if (!offer) {
        // Handle case where offer might be undefined (e.g., deleted or error)
        console.error('Offer not found for notification.');
        return;
      }
      if (offer && offer.userId) {
        this.userNotificationService.createNotification(
          offer.userId,
          `La candidature de ${applicantName} pour votre offre "${offer.title}" a été rejetée.`,
          `/offers/${offer.id}`
        ).subscribe();
      }

      // Notify Rejected Applicant
      const rejectedApplication = await this.applicationService.getApplicationById(applicationId).pipe(take(1)).toPromise();
      if (rejectedApplication && rejectedApplication.applicantUserId) {
        this.userNotificationService.createNotification(
          rejectedApplication.applicantUserId,
          `Votre candidature pour l'offre "${offer?.title}" a été rejetée.`,
          `/offers/${offer?.id}`
        ).subscribe();
      }

    } catch (error) {
      this.notificationService.error(`Échec du rejet de la candidature de ${applicantName}.`);
      console.error('Erreur lors du rejet de la candidature :', error);
    }
  }

  async shareOffer(offer: Offer): Promise<void> {
    const offerUrl = `${window.location.origin}/offers/${offer.id}`;
    const shareData = {
      title: offer.title,
      text: `Découvrez cette offre d'emploi sur JobQuartier : ${offer.title} - ${offer.description.substring(0, 100)}...`,
      url: offerUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        this.notificationService.success('Offre partagée avec succès !');
      } else {
        await navigator.clipboard.writeText(shareData.url);
        this.notificationService.info("Lien de l'offre copié dans le presse-papiers !");
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        this.notificationService.warning('Partage annulé.');
      } else {
        console.error("Erreur lors du partage de l'offre :", error);
        this.notificationService.error("Échec du partage de l'offre.");
      }
    }
  }
}
