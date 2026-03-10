import { Pipe, PipeTransform } from '@angular/core';
import { PaymentType, OfferStatus } from '../../core/models/offer.model'; // Import necessary types
import { ApplicationStatus } from '../../core/models/application.model';

@Pipe({
  name: 'translateEnum',
  standalone: true
})
export class TranslateEnumPipe implements PipeTransform {

  private translations: { [key: string]: string } = {
    // PaymentType translations
    'hour': 'Par Heure',
    'day': 'Par Jour',
    'fixed': 'Forfaitaire',

    // OfferStatus translations
    'PENDING_ADMIN_APPROVAL': "En Attente d'Approbation Admin",
    'ACTIVE': 'Active',
    'REJECTED_BY_ADMIN': 'Rejetée par Admin',
    'ASSIGNED': 'Attribuée',
    'COMPLETED': 'Terminée',

    // ApplicationStatus translations
    'PENDING': 'En Attente',
    'ACCEPTED': 'Acceptée',
    'REJECTED': 'Rejetée',
  };

  transform(value: string | undefined | null): string {
    if (value === undefined || value === null) {
      return '';
    }
    return this.translations[value] || value; // Return translated value or original if not found
  }
}
