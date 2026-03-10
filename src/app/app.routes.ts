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
import { ReportOfferComponent } from './features/report-offer/report-offer.component';
import { PhoneVerificationComponent } from './features/phone-verification/phone-verification.component'; // Import PhoneVerificationComponent
import { HelpComponent } from './features/static-pages/help/help.component'; // Import HelpComponent
import { PrivacyPolicyComponent } from './features/static-pages/privacy-policy/privacy-policy.component'; // Import PrivacyPolicyComponent
import { TermsOfUseComponent } from './features/static-pages/terms-of-use/terms-of-use.component'; // Import TermsOfUseComponent
import { SupportComponent } from './features/static-pages/support/support.component'; // Import SupportComponent
import { NotificationsComponent } from './features/notifications/notifications.component'; // Import NotificationsComponent
import { adminGuard } from './core/guards/admin.guard'; // Import adminGuard
import { loginGuard } from './core/guards/login.guard'; // Import loginGuard

export const routes: Routes = [
    { path: 'register', component: RegisterComponent },
    { path: 'login', component: LoginComponent },
    { path: 'forgot-password', component: PasswordResetComponent },
    { path: 'dashboard', component: DashboardComponent, canActivate: [loginGuard] }, // Apply loginGuard
    { path: 'create-offer', component: OfferCreationComponent, canActivate: [loginGuard] }, // Apply loginGuard
    { path: 'offers', component: OfferListComponent, canActivate: [loginGuard] }, // Apply loginGuard
    { path: 'offers/:id', component: OfferDetailsComponent },
    { path: 'apply/:offerId', component: ApplyComponent },
    { path: 'report-offer/:offerId', component: ReportOfferComponent },
    { path: 'phone-verification', component: PhoneVerificationComponent, canActivate: [loginGuard] }, // Apply loginGuard
    { path: 'help', component: HelpComponent },
    { path: 'privacy-policy', component: PrivacyPolicyComponent },
    { path: 'terms-of-use', component: TermsOfUseComponent },
    { path: 'support', component: SupportComponent },
    { path: 'notifications', component: NotificationsComponent, canActivate: [loginGuard] }, // Apply loginGuard
    { path: 'admin', component: AdminDashboardComponent, canActivate: [adminGuard] }, // Apply adminGuard
    { path: '', redirectTo: '/offers', pathMatch: 'full' },
];
