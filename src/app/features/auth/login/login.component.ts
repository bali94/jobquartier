import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { Router, RouterLink } from '@angular/router'; // Import RouterLink
import { GoogleLoginComponent } from '../google-login/google-login.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, GoogleLoginComponent, RouterLink], // Add RouterLink here
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  loginForm: FormGroup;
  errorMessage: string | null = null;

  constructor(private fb: FormBuilder, private authService: AuthService, private router: Router) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }

  onSubmit() {
    this.errorMessage = null; // Clear previous errors
    if (this.loginForm.valid) {
      const { email, password } = this.loginForm.value;
      this.authService.login(email, password).subscribe({
        next: (user) => {
          if (user) {
            console.log('Login successful!', user);
            // Redirect to a dashboard or home page after successful login
            this.router.navigate(['/']); // Assuming '/' is the home route
          }
        },
        error: (error) => {
          console.error('Login failed:', error);
          if (error.code === 'auth/invalid-credential') {
            this.errorMessage = 'Email ou mot de passe invalide.';
          } else {
            this.errorMessage = 'Échec de la connexion. Veuillez réessayer.';
          }
        }
      });
    }
  }
}
