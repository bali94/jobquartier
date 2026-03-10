import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { User as FirebaseUser } from '@angular/fire/auth';

@Component({
  selector: 'app-phone-verification',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './phone-verification.component.html',
  styleUrl: './phone-verification.component.css'
})
export class PhoneVerificationComponent implements OnInit, OnDestroy {
  phoneForm!: FormGroup;
  codeForm!: FormGroup;
  currentUser: FirebaseUser | null = null;
  verificationSent: boolean = false;
  recaptchaContainerId = 'recaptcha-container'; // ID for reCAPTCHA element

  private authSubscription!: Subscription;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private notificationService: NotificationService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.authSubscription = this.authService.currentUser.subscribe(user => {
      this.currentUser = user;
      if (!user) {
        this.notificationService.warning('Vous devez être connecté pour vérifier votre numéro de téléphone.');
        this.router.navigate(['/login']);
      } else if (user.phoneNumber) {
        // If user already has a phone number, pre-fill it
        this.phoneForm = this.fb.group({
          phoneNumber: [user.phoneNumber, Validators.required]
        });
      }
    });

    this.phoneForm = this.fb.group({
      phoneNumber: ['', [Validators.required, Validators.pattern(/^\+\d{10,15}$/)]] // E.g., +12345678900
    });

    this.codeForm = this.fb.group({
      verificationCode: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]]
    });
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
  }

  async sendCode(): Promise<void> {
    if (this.phoneForm.valid && this.currentUser) {
      const phoneNumber = this.phoneForm.get('phoneNumber')?.value;
      try {
        await this.authService.sendVerificationCode(phoneNumber, this.recaptchaContainerId);
        this.verificationSent = true;
        this.notificationService.success('Code de vérification envoyé à votre téléphone !');
      } catch (error: any) {
        console.error('Erreur lors de l\'envoi du code de vérification :', error);
        this.notificationService.error(`Échec de l'envoi du code de vérification : ${error.message || 'Veuillez réessayer.'}`);
      }
    } else {
      this.notificationService.warning('Veuillez entrer un numéro de téléphone valide (par exemple, +12345678900).');
      this.phoneForm.markAllAsTouched();
    }
  }

  async verifyCode(): Promise<void> {
    if (this.codeForm.valid && this.currentUser) {
      const verificationCode = this.codeForm.get('verificationCode')?.value;
      try {
        await this.authService.confirmVerificationCode(verificationCode);
        this.notificationService.success('Numéro de téléphone vérifié avec succès !');
        this.router.navigate(['/dashboard']); // Redirect to dashboard after verification
      } catch (error: any) {
        console.error('Erreur lors de la vérification du code :', error);
        this.notificationService.error(`Échec de la vérification du code : ${error.message || 'Veuillez réessayer.'}`);
      }
    } else {
      this.notificationService.warning('Veuillez entrer le code de vérification à 6 chiffres.');
      this.codeForm.markAllAsTouched();
    }
  }
}
