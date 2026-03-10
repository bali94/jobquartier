import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'joinDaysOfWeek',
  standalone: true
})
export class JoinDaysOfWeekPipe implements PipeTransform {

  transform(days: number[] | undefined): string {
    if (!days || days.length === 0) {
      return 'N/A';
    }
    const dayNames = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']; // French day names
    return days.map(dayIndex => dayNames[dayIndex]).join(', ');
  }

}
