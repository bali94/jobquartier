import { Component, OnInit, OnDestroy, HostListener, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule, TitleCasePipe } from '@angular/common';
import { OfferService } from '../../core/services/offer.service';
import { Offer, PaymentType } from '../../core/models/offer.model';
import { Subscription } from 'rxjs';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms'; // Import Validators
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { RouterLink } from '@angular/router';
import { QueryDocumentSnapshot } from '@angular/fire/firestore'; // Import QueryDocumentSnapshot
import { TranslateEnumPipe } from '../../shared/pipes/translate-enum.pipe'; // Import TranslateEnumPipe
import { VILLES, COMMUNES_ABIDJAN } from '../../shared/constants/location.constants'; // Import location constants

interface OfferWithDuration extends Offer {
  durationHours?: number;
}

@Component({
  selector: 'app-offer-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TitleCasePipe, RouterLink, TranslateEnumPipe], // Add TranslateEnumPipe here
  templateUrl: './offer-list.component.html',
  styleUrl: './offer-list.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush // Use OnPush strategy for performance
})
export class OfferListComponent implements OnInit, OnDestroy {
  offers: OfferWithDuration[] = [];
  searchForm: FormGroup;
  categories: string[] = ['Cuisine', 'Nettoyage', 'Tresses', "Manicure / pédicures", 'Batiment' , 'Livreur', 'Chauffeur', 'Coursier', 'Manawa', 'Jardinage', 'Réparations', 'Garde d\'enfants', 'Garde d\'animaux','Gérant magasin',  'Autre']; // Translated categories
  paymentTypes: PaymentType[] = ['hour', 'day', 'fixed'];
  villes: string[] = VILLES; // Use imported VILLES
  communesAbidjan: string[] = COMMUNES_ABIDJAN; // Use imported COMMUNES_ABIDJAN
  selectedCityFilter: string = ''; // Track selected city in filters

  showFilters: boolean = false; // New property for mobile filter toggle

  lastVisible: QueryDocumentSnapshot | null = null;
  hasMoreOffers: boolean = true;
  isLoading: boolean = false;
  private offersPerPage: number = 9; // Number of offers to load per page

  private calculateDuration(startTime: string, endTime: string): number {
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);

    const startDate = new Date();
    startDate.setHours(startHour, startMinute, 0, 0);

    const endDate = new Date();
    endDate.setHours(endHour, endMinute, 0, 0);

    // Handle overnight offers (endTime is on the next day)
    if (endDate < startDate) {
      endDate.setDate(endDate.getDate() + 1);
    }

    const durationMs = endDate.getTime() - startDate.getTime();
    return durationMs / (1000 * 60 * 60); // Convert milliseconds to hours
  }

  private formSubscription: Subscription | null = null;

  constructor(private offerService: OfferService, private fb: FormBuilder, private cdr: ChangeDetectorRef) {
    this.searchForm = this.fb.group({
      searchTerm: [''],
      city: [''],
      commune: [{ value: '', disabled: true }], // Initialize commune as disabled
      category: [''],
      paymentType: [''],
      minPrice: [null],
      maxPrice: [null],
      jobDate: ['']
    });
  }

  ngOnInit(): void {
    // Initial load of offers
    this.loadOffers();

    // Subscribe to city changes to update selectedCityFilter and commune field state
    this.searchForm.get('city')?.valueChanges.subscribe(city => {
      this.selectedCityFilter = city;
      const communeControl = this.searchForm.get('commune');
      if (city === 'Abidjan') {
        communeControl?.enable();
      } else if (city) { // If a city is selected but not Abidjan, allow free text and enable
        communeControl?.enable();
        communeControl?.setValue(''); // Clear commune if city changes from Abidjan
      } else { // No city selected
        communeControl?.disable();
        communeControl?.setValue('');
      }
    });


    // Subscribe to form value changes for filtering and reloading offers
    this.formSubscription = this.searchForm.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr))
    ).subscribe(() => {
      this.offers = []; // Clear current offers
      this.lastVisible = null; // Reset pagination
      this.hasMoreOffers = true; // Assume there are more offers
      this.loadOffers();
    });
  }

  ngOnDestroy(): void {
    this.formSubscription?.unsubscribe();
  }

  async loadOffers(loadMore: boolean = false): Promise<void> {
    if (this.isLoading || (!this.hasMoreOffers && loadMore)) {
      return;
    }

    this.isLoading = true;
    this.cdr.detectChanges(); // Manually trigger change detection for isLoading

    try {
      const formValues = this.searchForm.value;
      const result = await this.offerService.getFilteredOffers(formValues, loadMore ? this.lastVisible : null, this.offersPerPage);

      if (result.offers.length === 0) {
        this.hasMoreOffers = false;
      } else {
        const offersWithDuration: OfferWithDuration[] = result.offers.map(offer => {
          let durationHours: number | undefined;
          if (offer.startTime && offer.endTime) {
            durationHours = this.calculateDuration(offer.startTime, offer.endTime);
          }
          return { ...offer, durationHours };
        });
        this.offers = [...this.offers, ...offersWithDuration];
        this.lastVisible = result.lastVisible;
        if (result.offers.length < this.offersPerPage) { // If fewer offers than limit, no more to load
          this.hasMoreOffers = false;
        }
      }
    } catch (error) {
      console.error('Error loading offers:', error);
      // Optionally show a notification
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges(); // Manually trigger change detection for offers and isLoading
    }
  }

  // HostListener for infinite scrolling
  @HostListener('window:scroll', ['$event'])
  onScroll(): void {
    // Check if the user has scrolled to the bottom of the page
    if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 100 && this.hasMoreOffers && !this.isLoading) {
      this.loadOffers(true); // Load more offers
    }
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  clearFilters(): void {
    this.searchForm.reset({
      searchTerm: '',
      city: '',
      commune: { value: '', disabled: true }, // Ensure commune is reset and disabled
      category: '',
      paymentType: '',
      minPrice: null,
      maxPrice: null,
      jobDate: ''
    });
    // Manually trigger valueChanges for city to ensure commune field state is updated
    this.searchForm.get('city')?.setValue('');
  }
}
