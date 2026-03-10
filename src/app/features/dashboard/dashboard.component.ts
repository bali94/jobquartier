import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe, TitleCasePipe } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormArray, FormControl } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { OfferService } from '../../core/services/offer.service';
import { ApplicationService } from '../../core/services/application.service';
import { ImageUploadService } from '../../core/services/image-upload.service';
import { Router, RouterLink } from '@angular/router';
import { Observable, Subscription, of, BehaviorSubject, forkJoin } from 'rxjs';
import { map, switchMap, take, tap } from 'rxjs/operators';
import { User as FirebaseUser } from '@angular/fire/auth';
import { User } from '../../core/models/user.model';
import { Offer } from '../../core/models/offer.model';
import { Application } from '../../core/models/application.model';
import { NotificationService } from '../../core/services/notification.service';
import { TranslateEnumPipe } from '../../shared/pipes/translate-enum.pipe'; // Import TranslateEnumPipe
import { VILLES, COMMUNES_ABIDJAN } from '../../shared/constants/location.constants'; // Import location constants

interface OfferWithApplicationCount extends Offer {
  applicationCount: number;
}

// Interface to enrich Application with offerTitle for display
interface ApplicationWithOfferTitle extends Application {
  offerTitle?: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, DatePipe, TitleCasePipe, TranslateEnumPipe], // Add TranslateEnumPipe here
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit, OnDestroy {
  currentUser: FirebaseUser | null = null;
  userProfile: User | null = null;
  private authSubscription: Subscription | null = null;

  userOffers$!: Observable<OfferWithApplicationCount[]>; // Use the new interface
  private _userApplications = new BehaviorSubject<ApplicationWithOfferTitle[]>([]); // Use BehaviorSubject for applications with offer title
  userApplications$ = this._userApplications.asObservable(); // Public observable

  editMode: boolean = false;
  profileForm: FormGroup;
  activeTab: 'profile' | 'my_offers' | 'my_applications' = 'profile';

  selectedProfileImageFile: File | null = null;
  availableCities: string[] = VILLES; // Use imported VILLES
  communesAbidjan: string[] = COMMUNES_ABIDJAN; // Use imported COMMUNES_ABIDJAN
  selectedCity: string = ''; // Track selected city for profile editing

  constructor(
    private authService: AuthService,
    private offerService: OfferService,
    private applicationService: ApplicationService,
    private imageUploadService: ImageUploadService,
    public router: Router,
    private notificationService: NotificationService,
    private fb: FormBuilder
  ) {
    this.profileForm = this.fb.group({
      name: ['', Validators.required],
      phone: ['', Validators.required],
      city: ['', Validators.required], // Initialize city as required
      commune: [{ value: '', disabled: true }, Validators.required], // Initialize commune as disabled and required
      description: [''],
      aboutMe: [''], // Add aboutMe form control
      profileImageUrl: [''],
      workCities: this.fb.array([])
    });

    // Subscribe to city changes to update selectedCity and commune field
    this.profileForm.get('city')?.valueChanges.subscribe(city => {
      this.selectedCity = city;
      const communeControl = this.profileForm.get('commune');
      if (city === 'Abidjan') {
        communeControl?.enable();
        communeControl?.setValidators(Validators.required);
      } else if (city) { // If a city is selected but not Abidjan, allow free text and enable
        communeControl?.enable();
        communeControl?.setValidators(Validators.required);
        communeControl?.setValue(''); // Clear commune if city changes from Abidjan
      } else { // No city selected
        communeControl?.disable();
        communeControl?.setValue('');
        communeControl?.clearValidators();
      }
      communeControl?.updateValueAndValidity();
    });
  }

  ngOnInit(): void {
    this.authSubscription = this.authService.currentUser.subscribe(user => {
      this.currentUser = user;
      if (user) {
        this.authService.getUserProfile(user.uid).subscribe(profile => {
          this.userProfile = profile;
          this.patchFormWithProfileData();
          // Set initial selectedCity for the template
          if (profile?.city) {
            this.selectedCity = profile.city;
            // Manually trigger valueChanges logic for commune on initial load
            const communeControl = this.profileForm.get('commune');
            if (profile.city === 'Abidjan' || profile.city) {
              communeControl?.enable();
              communeControl?.setValidators(Validators.required);
            } else {
              communeControl?.disable();
              communeControl?.clearValidators();
            }
            communeControl?.updateValueAndValidity();
          }
        });

        // Enrich userOffers$ with application count
        this.userOffers$ = this.offerService.getUserOffers(user.uid).pipe(
          switchMap(offers => {
            if (offers.length === 0) {
              return of([]);
            }
            const applicationCountRequests = offers.map(offer =>
              this.applicationService.getApplicationsForOffer(offer.id!).pipe(take(1), map(apps => apps.length))
            );
            return forkJoin(applicationCountRequests).pipe(
              map(counts => {
                return offers.map((offer, index) => ({
                  ...offer,
                  applicationCount: counts[index]
                }));
              })
            );
          })
        );

        // Load user applications and update BehaviorSubject with offer titles
        this.applicationService.getApplicationsByUser(user.uid).pipe(
          switchMap(applications => {
            if (applications.length === 0) {
              return of([]);
            }
            const offerRequests = applications.map(app =>
              this.offerService.getOfferById(app.offerId, this.currentUser?.uid || null, this.userProfile?.isAdmin || false).pipe(take(1))
            );
            return forkJoin(offerRequests).pipe(
              map(offers => {
                return applications.map((app, index) => {
                  const offer = offers[index];
                  return {
                    ...app,
                    offerTitle: offer?.title || "Titre d'offre inconnu" // Add offer title
                  } as ApplicationWithOfferTitle; // Cast to new interface
                });
              })
            );
          })
        ).subscribe(applicationsWithTitles => {
          this._userApplications.next(applicationsWithTitles);
        });
      } else {
        this.userProfile = null;
        this.userOffers$ = of([]);
        this._userApplications.next([]); // Clear applications on logout
        this.router.navigate(['/login']);
      }
    });
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
    this._userApplications.complete(); // Complete the BehaviorSubject
  }

  toggleEditMode(): void {
    this.editMode = !this.editMode;
    if (this.editMode) {
      this.patchFormWithProfileData();
    }
  }

  patchFormWithProfileData(): void {
    if (this.userProfile) {
      this.profileForm.patchValue({
        name: this.userProfile.name,
        phone: this.userProfile.phone,
        city: this.userProfile.city || '',
        commune: this.userProfile.commune || '',
        description: this.userProfile.description || '',
        aboutMe: this.userProfile.aboutMe || '', // Patch aboutMe
        profileImageUrl: this.userProfile.profileImageUrl || ''
      });
      // After patching, ensure commune is correctly enabled/disabled based on city
      const cityValue = this.profileForm.get('city')?.value;
      const communeControl = this.profileForm.get('commune');
      if (cityValue === 'Abidjan' || cityValue) {
        communeControl?.enable();
      } else {
        communeControl?.disable();
      }
      communeControl?.updateValueAndValidity();


      const workCitiesFormArray = this.profileForm.get('workCities') as FormArray;
      workCitiesFormArray.clear();
      this.userProfile.workCities?.forEach(city => workCitiesFormArray.push(new FormControl(city)));
    }
  }

  onProfileImageSelected(event: Event): void {
    const element = event.currentTarget as HTMLInputElement;
    let fileList: FileList | null = element.files;
    if (fileList && fileList.length > 0) {
      this.selectedProfileImageFile = fileList[0];
    } else {
      this.selectedProfileImageFile = null;
    }
  }

  get workCitiesFormArray(): FormArray {
    return this.profileForm.get('workCities') as FormArray;
  }

  onWorkCityCheckboxChange(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const value = (event.target as HTMLInputElement).value;
    const formArray = this.workCitiesFormArray;

    if (checked) {
      formArray.push(new FormControl(value));
    } else {
      let i = 0;
      formArray.controls.forEach(control => {
        if (control.value === value) {
          formArray.removeAt(i);
          return;
        }
        i++;
      });
    }
  }

  async saveProfile(): Promise<void> {
    if (this.profileForm.valid && this.currentUser) {
      const updatedData: Partial<User> = this.profileForm.value;

      if (this.selectedProfileImageFile) {
        try {
          const filePath = `profile_images/${this.currentUser.uid}/${Date.now()}_${this.selectedProfileImageFile.name}`;
          const imageUrl = await this.imageUploadService.uploadImage(this.selectedProfileImageFile, filePath);
          updatedData.profileImageUrl = imageUrl;
          this.notificationService.success('Image de profil téléchargée avec succès !');
        } catch (uploadError) {
          console.error("Erreur lors du téléchargement de l'image de profil :", uploadError);
          this.notificationService.error("Échec du téléchargement de l'image de profil.");
          return;
        }
      }

      try {
        await this.authService.updateUserProfile(this.currentUser.uid, updatedData);
        this.editMode = false;
        this.selectedProfileImageFile = null;
        this.notificationService.success('Profil mis à jour avec succès !');
        console.log('Profil mis à jour avec succès !');
      } catch (error) {
        this.notificationService.error('Échec de la mise à jour du profil.');
        console.error('Échec de la mise à jour du profil :', error);
      }
    } else {
      this.notificationService.warning('Veuillez remplir tous les champs requis.');
      this.profileForm.markAllAsTouched();
    }
  }

  async withdrawApplication(applicationId: string, offerTitle: string): Promise<void> {
    if (confirm(`Êtes-vous sûr de vouloir retirer votre candidature pour l'offre "${offerTitle}" ?`)) {
      try {
        await this.applicationService.deleteApplication(applicationId);
        this.notificationService.success(`Votre candidature pour l'offre "${offerTitle}" a été retirée avec succès.`);
        console.log('Candidature retirée :', applicationId);

        // Update the BehaviorSubject to remove the deleted application
        const currentApplications = this._userApplications.getValue();
        this._userApplications.next(currentApplications.filter(app => app.id !== applicationId));

      } catch (error) {
        this.notificationService.error(`Échec du retrait de votre candidature pour l'offre "${offerTitle}".`);
        console.error('Erreur lors du retrait de la candidature :', error);
      }
    }
  }

/*   async seedOffers(): Promise<void> {
    if (this.currentUser) {
      try {
        await this.offerService.seedSampleOffers(this.currentUser.uid);
        console.log("Offres d'exemple ajoutées avec succès depuis le Tableau de bord !");
      } catch (error) {
        console.error("Erreur lors de l'ajout des offres d'exemple :", error);
      }
    } else {
      console.warn("Impossible d'ajouter des offres : Aucun utilisateur connecté.");
    }
  } */

  setActiveTab(tab: 'profile' | 'my_offers' | 'my_applications'): void {
    this.activeTab = tab;
  }

  async logout(): Promise<void> {
    try {
      await this.authService.logout();
      this.router.navigate(['/login']);
    } catch (error) {
      console.error('Échec de la déconnexion :', error);
    }
  }
}
