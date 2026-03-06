import { Routes } from '@angular/router';
import { RegisterComponent } from './features/auth/register/register.component';
import { LoginComponent } from './features/auth/login/login.component';
import { PasswordResetComponent } from './features/auth/password-reset/password-reset.component';
import { DashboardComponent } from './features/dashboard/dashboard.component'; // Import DashboardComponent

export const routes: Routes = [
    { path: 'register', component: RegisterComponent },
    { path: 'login', component: LoginComponent },
    { path: 'forgot-password', component: PasswordResetComponent },
    { path: 'dashboard', component: DashboardComponent },
    { path: '', redirectTo: '/dashboard', pathMatch: 'full' }, // Redirect empty path to dashboard
];
