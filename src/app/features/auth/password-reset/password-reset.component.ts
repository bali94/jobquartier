import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { Router, RouterLink } from '@angular/router'; // Import RouterLink

@Component({
  selector: 'app-password-reset',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink], // Add RouterLink here
  templateUrl: './password-reset.component.html',
  styleUrl: './password-reset.component.css'
})
export class PasswordResetComponent {
  passwordResetForm: FormGroup;
  message: string | null = null;
  errorMessage: string | null = null;

  constructor(private fb: FormBuilder, private authService: AuthService, private router: Router) {
    this.passwordResetForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });
  }

  async onSubmit() {
    this.message = null;
    this.errorMessage = null;
    if (this.passwordResetForm.valid) {
      const { email } = this.passwordResetForm.value;
      try {
        await this.authService.sendPasswordResetEmail(email);
        this.message = 'Email de réinitialisation du mot de passe envoyé avec succès ! Veuillez vérifier votre boîte de réception.';
        this.passwordResetForm.reset();
      } catch (error: any) {
        console.error('Password reset failed:', error);
        if (error.code === 'auth/user-not-found') {
          this.errorMessage = "Aucun utilisateur trouvé avec cette adresse e-mail.";
        } else {
          this.errorMessage = "Échec de l'envoi de l'e-mail de réinitialisation du mot de passe. Veuillez réessayer.";
        }
      }
    }
  }
}
