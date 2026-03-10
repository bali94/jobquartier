import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, TitleCasePipe } from '@angular/common';
import { OfferService } from '../../../core/services/offer.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ReportService } from '../../../core/services/report.service';
import { Offer } from '../../../core/models/offer.model';
import { Report } from '../../../core/models/report.model';
import { User } from '../../../core/models/user.model'; // Import User model
import { Observable, Subscription, combineLatest, take } from 'rxjs'; // Import combineLatest
import { AuthService } from '../../../core/services/auth.service';
import { Router, RouterLink } from '@angular/router';
import { ReplaceUnderscorePipe } from '../../../shared/pipes/replace-underscore.pipe';
import { TranslateEnumPipe } from '../../../shared/pipes/translate-enum.pipe'; // Import TranslateEnumPipe
import { UserNotificationService } from '../../../core/services/user-notification.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, TitleCasePipe, RouterLink, ReplaceUnderscorePipe, TranslateEnumPipe], // Add TranslateEnumPipe here
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css'
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  pendingOffers$!: Observable<Offer[]>;
  allOffers$!: Observable<Offer[]>;
  pendingReports$!: Observable<Report[]>;
  allUsers$!: Observable<User[]>;
  activeTab: 'pending_offers' | 'all_offers' | 'reports' | 'users' = 'pending_offers'; // Default active tab
  currentAdminUserId: string | null = null; // New property to store admin user ID

  private dataSubscription: Subscription | null = null;

  constructor(
    private offerService: OfferService,
    private authService: AuthService,
    private router: Router, // Keep router for potential internal navigation if needed later
    private notificationService: NotificationService,
    private reportService: ReportService,
    private userNotificationService: UserNotificationService // Inject UserNotificationService
  ) { }

  ngOnInit(): void {
    // The AdminGuard ensures only admins reach this point
    this.authService.currentUser.pipe(take(1)).subscribe(user => {
      this.currentAdminUserId = user?.uid || null;
    });
    this.loadAdminData();
  }

  ngOnDestroy(): void {
    this.dataSubscription?.unsubscribe();
  }

  loadAdminData(): void {
    this.pendingOffers$ = this.offerService.getPendingOffers();
    this.pendingOffers$.subscribe(offers => {
      console.log('Offres en attente reçues :', offers);
      if (offers.length === 0) {
        console.log('Aucune offre en attente de l\'observable.');
      }
    });

    this.allOffers$ = this.offerService.getAllOffers();
    this.allOffers$.subscribe(offers => {
      console.log('Toutes les offres reçues :', offers);
    });

    this.pendingReports$ = this.reportService.getReportsByStatus('PENDING');
    this.pendingReports$.subscribe(reports => {
      console.log('Rapports en attente reçus :', reports);
    });

    this.allUsers$ = this.authService.getAllUsers();
    this.allUsers$.subscribe(users => {
      console.log('Tous les utilisateurs reçus :', users);
    });
  }

  setActiveTab(tab: 'pending_offers' | 'all_offers' | 'reports' | 'users'): void {
    this.activeTab = tab;
  }


  async approveOffer(offerId: string, offerTitle: string): Promise<void> {
    try {
      // First, get the offer to find the userId
      const offer = await this.offerService.getOfferById(offerId, this.currentAdminUserId, true).pipe(take(1)).toPromise(); // Pass viewer info
      if (!offer) {
        throw new Error('Offer not found');
      }

      await this.offerService.updateOffer(offerId, { status: 'ACTIVE' });
      this.notificationService.success(`L'offre "${offerTitle}" a été approuvée avec succès !`);
      console.log('Offre approuvée :', offerId);

      // Create a persistent notification for the offer creator
      this.userNotificationService.createNotification(
        offer.userId,
        `Votre offre "${offerTitle}" a été approuvée et est maintenant active !`,
        `/offers/${offerId}`
      ).subscribe({
        next: () => console.log(`Notification envoyée au créateur de l'offre ${offer.userId}`),
        error: (err:any) => console.error('Erreur lors de l\'envoi de la notification :', err)
      });

    } catch (error: any) {
      this.notificationService.error(`Échec de l'approbation de l'offre "${offerTitle}".`);
      console.error('Erreur lors de l\'approbation de l\'offre :', error);
    }
  }

  async rejectOffer(offerId: string, offerTitle: string): Promise<void> {
    try {
      // First, get the offer to find the userId
      const offer = await this.offerService.getOfferById(offerId, this.currentAdminUserId, true).pipe(take(1)).toPromise(); // Pass viewer info
      if (!offer) {
        throw new Error('Offer not found');
      }

      await this.offerService.updateOffer(offerId, { status: 'REJECTED_BY_ADMIN' });
      this.notificationService.info(`L'offre "${offerTitle}" a été rejetée.`);
      console.log('Offre rejetée :', offerId);

      // Create a persistent notification for the offer creator
      this.userNotificationService.createNotification(
        offer.userId,
        `Votre offre "${offerTitle}" a été rejetée par l'administrateur.`,
        `/offers/${offerId}`
      ).subscribe({
        next: () => console.log(`Notification envoyée au créateur de l'offre ${offer.userId}`),
        error: (err:any) => console.error('Erreur lors de l\'envoi de la notification :', err)
      });

    } catch (error: any) {
      this.notificationService.error(`Échec du rejet de l'offre "${offerTitle}".`);
      console.error('Erreur lors du rejet de l\'offre :', error);
    }
  }

  async deleteOffer(offerId: string, offerTitle: string): Promise<void> {
    if (confirm(`Êtes-vous sûr de vouloir supprimer l'offre "${offerTitle}" ? Cette action est irréversible.`)) {
      try {
        await this.offerService.deleteOffer(offerId);
        this.notificationService.success(`L'offre "${offerTitle}" a été supprimée avec succès.`);
        console.log('Offre supprimée :', offerId);
      } catch (error) {
        this.notificationService.error(`Échec de la suppression de l'offre "${offerTitle}".`);
        console.error('Erreur lors de la suppression de l\'offre :', error);
      }
    }
  }

  async resolveReport(reportId: string): Promise<void> {
    try {
      await this.reportService.updateReportStatus(reportId, 'RESOLVED');
      this.notificationService.success('Rapport résolu avec succès !');
      console.log('Rapport résolu :', reportId);
    } catch (error) {
      this.notificationService.error('Échec de la résolution du rapport.');
      console.error('Erreur lors de la résolution du rapport :', error);
    }
  }

  async dismissReport(reportId: string): Promise<void> {
    try {
      await this.reportService.updateReportStatus(reportId, 'REJECTED');
      this.notificationService.info('Rapport ignoré.');
      console.log('Rapport ignoré :', reportId);
    } catch (error) {
      this.notificationService.error('Échec de l\'ignorance du rapport.');
      console.error('Erreur lors de l\'ignorance du rapport :', error);
    }
  }

  async toggleUserBlockStatus(uid: string, currentStatus: boolean, userName: string): Promise<void> {
    const newStatus = !currentStatus;
    const action = newStatus ? 'bloquer' : 'débloquer';
    if (confirm(`Êtes-vous sûr de vouloir ${action} l'utilisateur "${userName}" ?`)) {
      try {
        await this.authService.updateUserBlockStatus(uid, newStatus);
        this.notificationService.success(`L'utilisateur "${userName}" a été ${action}é avec succès !`);
        console.log(`Utilisateur ${action}é :`, uid);
      } catch (error) {
        this.notificationService.error(`Échec de l'${action} de l'utilisateur "${userName}".`);
        console.error(`Erreur lors du ${action} de l'utilisateur :`, error);
      }
    }
  }
}
