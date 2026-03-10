import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent {
  registerForm: FormGroup;
  errorMessage: string | null = null; // To display registration errors

  constructor(private fb: FormBuilder, private authService: AuthService, private router: Router) {
    this.registerForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      phone: ['', Validators.required],
    });
  }

  ngOnInit(){
    this.registerForm
    debugger

  }
  async onSubmit() {
    this.errorMessage = null; // Clear previous errors
    if (this.registerForm.valid) {
      const { name, email, password, phone } = this.registerForm.value;
      try {
        await this.authService.register(name, email, password, phone);
        console.log('Registration successful!');
        // Redirect to a dashboard or login page after successful registration
        this.router.navigate(['/login']); // Assuming a login route exists
      } catch (error: any) {
        console.error('Registration failed:', error);
        // Display user-friendly error message
        if (error.code === 'auth/email-already-in-use') {
          this.errorMessage = "L'adresse e-mail est déjà utilisée par un autre compte.";
        } else if (error.code === 'auth/weak-password') {
          this.errorMessage = "Le mot de passe doit contenir au moins 6 caractères.";
        } else {
          this.errorMessage = "Échec de l'inscription. Veuillez réessayer.";
        }
      }
    }
  }
}
