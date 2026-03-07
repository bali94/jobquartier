import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, TitleCasePipe } from '@angular/common';
import { OfferService } from '../../core/services/offer.service';
import { Offer, PaymentType } from '../../core/models/offer.model';
import { Observable, Subscription } from 'rxjs';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { debounceTime, distinctUntilChanged, switchMap, startWith } from 'rxjs/operators'; // Import startWith
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-offer-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TitleCasePipe, RouterLink],
  templateUrl: './offer-list.component.html',
  styleUrl: './offer-list.component.css'
})
export class OfferListComponent implements OnInit, OnDestroy {
  offers$!: Observable<Offer[]>;
  searchForm: FormGroup;
  categories: string[] = ['Cleaning', 'Gardening', 'Repairs', 'Childcare', 'Pet Care', 'Other']; // Example categories
  paymentTypes: PaymentType[] = ['hour', 'day', 'fixed'];
  showFilters: boolean = false; // New property for mobile filter toggle

  private offersSubscription: Subscription | null = null;

  constructor(private offerService: OfferService, private fb: FormBuilder) {
    this.searchForm = this.fb.group({
      searchTerm: [''],
      city: [''],
      commune: [''],
      category: [''],
      paymentType: [''],
      minPrice: [null],
      maxPrice: [null],
      jobDate: ['']
    });
    // Initialize offers$ in ngOnInit for a proper start with initial form values
  }

  ngOnInit(): void {
    this.offers$ = this.searchForm.valueChanges.pipe(
      startWith(this.searchForm.value), // Emit initial form value on component initialization
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(formValues => this.offerService.getFilteredOffers(formValues))
    );
   // debugger // Removed debugger statement
  }

  ngOnDestroy(): void {
    this.offersSubscription?.unsubscribe();
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }


  // Method to clear filters (optional, could be a reset button)
  clearFilters(): void {
    this.searchForm.reset({
      searchTerm: '',
      city: '',
      commune: '',
      category: '',
      paymentType: '',
      minPrice: null,
      maxPrice: null,
      jobDate: ''
    });
  }
}
