import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { Observable } from 'rxjs';
import { NetworkService } from '../../core/service/network.service';
import { Person } from '../../models/person.model';

@Component({
  selector: 'app-network',
  imports: [MatButtonModule, MatCardModule],
  templateUrl: './network.html',
  styleUrl: './network.css'
})
export class Network {
  private readonly service = inject(NetworkService);
  readonly people = signal<Person[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  constructor() {
    this.update(this.service.getPeople());
  }

  connect(person: Person): void {
    this.update(this.service.connect(person.id));
  }

  remove(person: Person): void {
    this.update(this.service.remove(person.id));
  }

  private update(request: Observable<Person[]>): void {
    this.error.set('');
    request.subscribe({
      next: people => {
        this.people.set(people);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Your network could not be updated. Please try again.');
        this.loading.set(false);
      }
    });
  }
}
