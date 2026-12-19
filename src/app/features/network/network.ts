import { AsyncPipe } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { BehaviorSubject, Observable } from 'rxjs';
import { NetworkService } from '../../core/service/network.service';
import { Person } from '../../models/person.model';

@Component({
  selector: 'app-network',
  imports: [AsyncPipe, MatButtonModule, MatCardModule],
  templateUrl: './network.html',
  styleUrl: './network.css'
})
export class Network {
  readonly people = new BehaviorSubject<Person[]>([]);
  readonly loading = new BehaviorSubject(true);
  readonly error = new BehaviorSubject('');

  constructor(private service: NetworkService) {
    this.update(this.service.getPeople());
  }

  connect(person: Person): void {
    this.update(this.service.connect(person.id));
  }

  remove(person: Person): void {
    this.update(this.service.remove(person.id));
  }

  private update(request: Observable<Person[]>): void {
    this.error.next('');
    request.subscribe({
      next: people => {
        this.people.next(people);
        this.loading.next(false);
      },
      error: () => {
        this.error.next('Your network could not be updated. Please try again.');
        this.loading.next(false);
      }
    });
  }
}
