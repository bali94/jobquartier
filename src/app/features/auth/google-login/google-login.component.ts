import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-google-login',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './google-login.component.html',
  styleUrl: './google-login.component.css'
})
export class GoogleLoginComponent {
  errorMessage: string | null = null;

  constructor(private authService: AuthService, private router: Router) { }

  async onGoogleLogin() {
    this.errorMessage = null; // Clear previous errors
    try {
      await this.authService.googleLogin().subscribe({
        next: (user) => {
          if (user) {
            console.log('Google Login successful!', user);
            // Redirect to a dashboard or home page after successful login
            this.router.navigate(['/']); // Assuming '/' is the home route
          }
        },
        error: (error) => {
          console.error('Google Login failed:', error);
          this.errorMessage = 'Google login failed. Please try again.';
        }
      });
    } catch (error) {
      console.error('Google Login failed:', error);
      this.errorMessage = 'Google login failed. Please try again.';
    }
  }
}
