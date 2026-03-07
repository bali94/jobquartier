import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { OfferService } from '../../core/services/offer.service';
import { AuthService } from '../../core/services/auth.service';
import { Router, RouterLink } from '@angular/router'; // Import RouterLink
import { Timestamp } from '@angular/fire/firestore';
import { Offer, PaymentType } from '../../core/models/offer.model';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-offer-creation',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink], // Add RouterLink here
  templateUrl: './offer-creation.component.html',
  styleUrl: './offer-creation.component.css'
})
export class OfferCreationComponent implements OnInit, OnDestroy {
  offerForm: FormGroup;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  categories: string[] = ['Cleaning', 'Gardening', 'Repairs', 'Childcare', 'Pet Care', 'Other']; // Example categories
  paymentTypes: PaymentType[] = ['hour', 'day', 'fixed'];

  private currentUserUid: string | null = null;
  private authSubscription: Subscription | null = null;

  constructor(
    private fb: FormBuilder,
    private offerService: OfferService,
    private authService: AuthService,
    private router: Router
  ) {
    this.offerForm = this.fb.group({
      title: ['', Validators.required],
      description: ['', Validators.required],
      category: ['', Validators.required],
      city: ['', Validators.required],
      commune: ['', Validators.required],
      address: [''], // Optional
      jobDate: ['', Validators.required],
      startTime: ['', Validators.required],
      endTime: ['', Validators.required],
      paymentType: ['hour', Validators.required],
      price: [null, [Validators.required, Validators.min(0)]],
      workersNeeded: [1, [Validators.required, Validators.min(1)]],
      contactPhone: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.authSubscription = this.authService.currentUser.subscribe(user => {
      if (user) {
        this.currentUserUid = user.uid;
      } else {
        this.router.navigate(['/login']); // Redirect if not logged in
      }
    });
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
  }

  async onSubmit() {
    this.errorMessage = null;
    this.successMessage = null;

    if (this.offerForm.valid && this.currentUserUid) {
      const formValue = this.offerForm.value;

      // Convert jobDate string to Firestore Timestamp
      const jobDate = Timestamp.fromDate(new Date(formValue.jobDate));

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
      };

      try {
        this.offerService.createOffer(newOffer, this.currentUserUid).subscribe({
          next: (createdOffer) => {
            this.successMessage = 'Offer created successfully and is awaiting admin approval!';
            console.log('Offer created:', createdOffer);
            this.offerForm.reset();
            // Optionally redirect to a page showing user's offers or dashboard
            // this.router.navigate(['/my-offers']);
          },
          error: (error) => {
            console.error('Error creating offer:', error);
            this.errorMessage = 'Failed to create offer. Please try again.';
          }
        });
      } catch (error) {
        console.error('Error creating offer:', error);
        this.errorMessage = 'Failed to create offer. Please try again.';
      }
    } else {
      this.errorMessage = 'Please fill out all required fields.';
      this.offerForm.markAllAsTouched();
    }
  }
}
