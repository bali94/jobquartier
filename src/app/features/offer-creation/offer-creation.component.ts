import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormArray, FormControl } from '@angular/forms'; // Import FormArray, FormControl
import { OfferService } from '../../core/services/offer.service';
import { AuthService } from '../../core/services/auth.service';
import { ImageUploadService } from '../../core/services/image-upload.service'; // Import ImageUploadService
import { Router, RouterLink } from '@angular/router';
import { Timestamp } from '@angular/fire/firestore';
import { Offer, PaymentType } from '../../core/models/offer.model';
import { Subscription } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service'; // Import NotificationService
import { TranslateEnumPipe } from '../../shared/pipes/translate-enum.pipe'; // Import TranslateEnumPipe
import { VILLES, COMMUNES_ABIDJAN } from '../../shared/constants/location.constants'; // Import location constants

@Component({
  selector: 'app-offer-creation',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TranslateEnumPipe], // Add TranslateEnumPipe here
  templateUrl: './offer-creation.component.html',
  styleUrl: './offer-creation.component.css'
})
export class OfferCreationComponent implements OnInit, OnDestroy {
  offerForm: FormGroup;
  categories: string[] = ['Cuisine', 'Nettoyage', 'Tresses', "Manicure / pédicures", 'Batiment' , 'Livreur', 'Chauffeur', 'Coursier', 'Manawa', 'Jardinage', 'Réparations', 'Garde d\'enfants', 'Garde d\'animaux','Gérant magasin',  'Autre']; // Translated categories
  paymentTypes: PaymentType[] = ['hour', 'day', 'fixed'];
  recurrencePatterns: ('daily' | 'weekly' | 'monthly')[] = ['daily', 'weekly', 'monthly'];
  daysOfTheWeek = [
    { name: 'Monday', value: 1 },
    { name: 'Tuesday', value: 2 },
    { name: 'Wednesday', value: 3 },
    { name: 'Thursday', value: 4 },
    { name: 'Friday', value: 5 },
    { name: 'Saturday', value: 6 },
    { name: 'Sunday', value: 0 }
  ];

  villes: string[] = VILLES; // Use imported VILLES
  communesAbidjan: string[] = COMMUNES_ABIDJAN; // Use imported COMMUNES_ABIDJAN
  selectedCity: string = ''; // Track selected city

  selectedFile: File | null = null; // New property for selected image file

  private currentUserUid: string | null = null;
  private authSubscription: Subscription | null = null;

  constructor(
    private fb: FormBuilder,
    private offerService: OfferService,
    private authService: AuthService,
    private imageUploadService: ImageUploadService, // Inject ImageUploadService
    private router: Router,
    private notificationService: NotificationService // Inject NotificationService
  ) {
    this.offerForm = this.fb.group({
      title: ['', Validators.required],
      description: ['', Validators.required],
      category: ['', Validators.required],
      city: ['', Validators.required], // Initialize city as required
      commune: [{ value: '', disabled: true }, Validators.required], // Initialize commune as disabled and required
      address: [''],
      jobDate: ['', Validators.required],
      startTime: ['', Validators.required],
      endTime: ['', Validators.required],
      paymentType: ['hour', Validators.required],
      price: [null, [Validators.required, Validators.min(0)]],
      workersNeeded: [1, [Validators.required, Validators.min(1)]],
      contactPhone: ['', Validators.required],
      isUrgent: [false],
      isRecurring: [false], // New form control for recurrence
      recurrencePattern: [{ value: '', disabled: true }], // Disabled by default
      recurrenceEndDate: [{ value: '', disabled: true }], // Disabled by default
      daysOfWeek: this.fb.array([]) // For weekly recurrence
    });

    // Subscribe to city changes to update selectedCity and commune field
    this.offerForm.get('city')?.valueChanges.subscribe(city => {
      this.selectedCity = city;
      const communeControl = this.offerForm.get('commune');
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

    // Watch for changes in isRecurring to enable/disable recurrence fields
    this.offerForm.get('isRecurring')?.valueChanges.subscribe(isRecurring => {
      if (isRecurring) {
        this.offerForm.get('recurrencePattern')?.enable();
        this.offerForm.get('recurrenceEndDate')?.enable();
      } else {
        this.offerForm.get('recurrencePattern')?.disable();
        this.offerForm.get('recurrencePattern')?.setValue(''); // Clear value when disabled
        this.offerForm.get('recurrenceEndDate')?.disable();
        this.offerForm.get('recurrenceEndDate')?.setValue(''); // Clear value when disabled
        (this.offerForm.get('daysOfWeek') as FormArray).clear(); // Clear selected days
      }
    });

    // Watch for changes in recurrencePattern to add/remove daysOfWeek validators
    this.offerForm.get('recurrencePattern')?.valueChanges.subscribe(pattern => {
      const daysOfWeekArray = this.offerForm.get('daysOfWeek') as FormArray;
      if (pattern === 'weekly') {
        daysOfWeekArray.setValidators(Validators.required);
      } else {
        daysOfWeekArray.clearValidators();
        daysOfWeekArray.clear(); // Clear selections if pattern changes
      }
      daysOfWeekArray.updateValueAndValidity();
    });
  }

  ngOnInit(): void {
    this.authSubscription = this.authService.currentUser.subscribe(user => {
      this.currentUserUid = user ? user.uid : null;
      if (!this.currentUserUid) {
        this.router.navigate(['/login']);
      }
    });
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
  }

  get daysOfWeekFormArray(): FormArray {
    return this.offerForm.get('daysOfWeek') as FormArray;
  }

  onCheckboxChange(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const value = parseInt((event.target as HTMLInputElement).value, 10);
    const formArray = this.daysOfWeekFormArray;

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

  onFileSelected(event: Event): void {
    const element = event.currentTarget as HTMLInputElement;
    let fileList: FileList | null = element.files;
    if (fileList && fileList.length > 0) {
      this.selectedFile = fileList[0];
    } else {
      this.selectedFile = null;
    }
  }

  async onSubmit() {
    // this.errorMessage = null; // Removed
    // this.successMessage = null; // Removed

    if (!this.currentUserUid) {
      this.notificationService.error('Utilisateur non connecté.');
      this.router.navigate(['/login']);
      return;
    }

    if (this.offerForm.valid) {
      const formValue = this.offerForm.getRawValue();

      const jobDate = Timestamp.fromDate(new Date(formValue.jobDate));
      const recurrenceEndDate = formValue.recurrenceEndDate ? Timestamp.fromDate(new Date(formValue.recurrenceEndDate)) : null;

      let imageUrl: string | null = null;
      if (this.selectedFile) {
        try {
          const filePath = `offer_images/${this.currentUserUid}/${Date.now()}_${this.selectedFile.name}`;
          imageUrl = await this.imageUploadService.uploadImage(this.selectedFile, filePath);
          this.notificationService.success('Image téléchargée avec succès !');
        } catch (uploadError) {
          console.error('Erreur lors du téléchargement de l\'image :', uploadError);
          this.notificationService.error('Échec du téléchargement de l\'image. Veuillez réessayer.');
          return; // Stop form submission if image upload fails
        }
      }

      const newOffer: Omit<Offer, 'id' | 'createdAt' | 'updatedAt' | 'status'> = {
        userId: this.currentUserUid,
        title: formValue.title,
        description: formValue.description,
        category: formValue.category,
        city: formValue.city,
        commune: formValue.commune,
        address: formValue.address,
        jobDate: jobDate,
        startTime: formValue.startTime,
        endTime: formValue.endTime,
        paymentType: formValue.paymentType,
        price: formValue.price,
        workersNeeded: formValue.workersNeeded,
        contactPhone: formValue.contactPhone,
        isUrgent: formValue.isUrgent,
        isRecurring: formValue.isRecurring,
        recurrencePattern: formValue.isRecurring ? formValue.recurrencePattern : null,
        recurrenceEndDate: formValue.isRecurring ? recurrenceEndDate : null,
        daysOfWeek: (formValue.isRecurring && formValue.recurrencePattern === 'weekly') ? formValue.daysOfWeek : null,
        imageUrl: imageUrl // Include imageUrl in the new offer
      };

      try {
        this.offerService.createOffer(newOffer, this.currentUserUid).subscribe({
          next: (createdOffer) => {
            // this.successMessage = 'Offer created successfully and is awaiting admin approval!'; // Removed
            this.notificationService.success('Offre créée avec succès !');
            console.log('Offre créée :', createdOffer);
            this.offerForm.reset({ isUrgent: false, isRecurring: false });
            this.selectedFile = null; // Clear selected file
            this.router.navigate(['/dashboard']);
          },
          error: (error) => {
            console.error('Erreur lors de la création de l\'offre :', error);
            // this.errorMessage = 'Failed to create offer. Please try again.'; // Removed
            this.notificationService.error('Échec de la création de l\'offre. Veuillez réessayer.');
          }
        });
      } catch (error) {
        console.error('Erreur lors de la création de l\'offre :', error);
        // this.errorMessage = 'Failed to create offer. Please try again.'; // Removed
        this.notificationService.error('Échec de la création de l\'offre. Veuillez réessayer.');
      }
    } else {
      // this.errorMessage = 'Please fill out all required fields.'; // Removed
      this.notificationService.warning('Veuillez remplir tous les champs requis.');
      this.offerForm.markAllAsTouched();
    }
  }
}
