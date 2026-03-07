import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, TitleCasePipe } from '@angular/common';
import { OfferService } from '../../../core/services/offer.service';
import { NotificationService } from '../../../core/services/notification.service'; // Import NotificationService
import { Offer } from '../../../core/models/offer.model';
import { Observable, Subscription } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, TitleCasePipe, RouterLink],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css'
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  pendingOffers$!: Observable<Offer[]>;
  isAdmin: boolean = false;

  private authSubscription: Subscription | null = null;

  constructor(
    private offerService: OfferService,
    private authService: AuthService,
    private router: Router,
    private notificationService: NotificationService // Inject NotificationService
  ) { }

  ngOnInit(): void {
    try {
       this.authSubscription = this.authService.currentUser.subscribe(user => {
      if (user) {
        this.authService.getUserProfile(user.uid).subscribe(profile => {
          if (profile?.isAdmin) {
            this.isAdmin = true;
            this.pendingOffers$ = this.offerService.getPendingOffers();
            this.pendingOffers$.subscribe(offers => {
              console.log('Pending Offers received:', offers);
              if (offers.length === 0) {
                console.log('No pending offers from observable.');
              }
            }); // New method in OfferService
          } else {
            this.isAdmin = false;
            this.router.navigate(['/dashboard']); // Redirect if not admin
          }
        });
      } else {
        this.isAdmin = false;
        this.router.navigate(['/login']); // Redirect if not logged in
      }
    });
    } catch (error) {
      // debugger // Removed debugger
      this.notificationService.error('An unexpected error occurred while loading admin data.');
    }
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
  }

  async approveOffer(offerId: string, offerTitle: string): Promise<void> {
    try {
      await this.offerService.updateOffer(offerId, { status: 'ACTIVE' });
      this.notificationService.success(`Offer "${offerTitle}" approved successfully!`);
      console.log('Offer approved:', offerId);
    } catch (error) {
      this.notificationService.error(`Failed to approve offer "${offerTitle}".`);
      console.error('Error approving offer:', error);
    }
  }

  async rejectOffer(offerId: string, offerTitle: string): Promise<void> {
    try {
      await this.offerService.updateOffer(offerId, { status: 'REJECTED_BY_ADMIN' });
      this.notificationService.info(`Offer "${offerTitle}" rejected.`);
      console.log('Offer rejected:', offerId);
    } catch (error) {
      this.notificationService.error(`Failed to reject offer "${offerTitle}".`);
      console.error('Error rejecting offer:', error);
    }
  }
}
