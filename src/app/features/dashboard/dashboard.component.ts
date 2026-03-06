import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { User as FirebaseUser } from '@angular/fire/auth';
import { User } from '../../core/models/user.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit, OnDestroy {
  currentUser: FirebaseUser | null = null;
  userProfile: User | null = null;
  private authSubscription: Subscription | null = null;

  constructor(private authService: AuthService, public router: Router) { }

  ngOnInit(): void {
    this.authSubscription = this.authService.currentUser.subscribe(user => {
      this.currentUser = user;
      if (user) {
        // Fetch user profile from Firestore if logged in
        this.authService.getUserProfile(user.uid).subscribe(profile => {
          this.userProfile = profile;
        });
      } else {
        this.userProfile = null;
        // If no user, redirect to login (or home, depending on desired flow)
        this.router.navigate(['/login']);
      }
    });
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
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
