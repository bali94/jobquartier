import { Routes } from '@angular/router';
import { RegisterComponent } from './features/auth/register/register.component';
import { LoginComponent } from './features/auth/login/login.component';
import { PasswordResetComponent } from './features/auth/password-reset/password-reset.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { OfferCreationComponent } from './features/offer-creation/offer-creation.component';
import { OfferListComponent } from './features/offer-list/offer-list.component';
import { OfferDetailsComponent } from './features/offer-details/offer-details.component';
import { AdminDashboardComponent } from './features/admin/admin-dashboard/admin-dashboard.component';
import { ApplyComponent } from './features/apply/apply.component';
import { ReportOfferComponent } from './features/report-offer/report-offer.component'; // Import ReportOfferComponent

export const routes: Routes = [
    { path: 'register', component: RegisterComponent },
    { path: 'login', component: LoginComponent },
    { path: 'forgot-password', component: PasswordResetComponent },
    { path: 'dashboard', component: DashboardComponent },
    { path: 'create-offer', component: OfferCreationComponent },
    { path: 'offers', component: OfferListComponent },
    { path: 'offers/:id', component: OfferDetailsComponent },
    { path: 'apply/:offerId', component: ApplyComponent },
    { path: 'report-offer/:offerId', component: ReportOfferComponent }, // Add the report offer route
    { path: 'admin', component: AdminDashboardComponent },
    { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
];
