import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Person } from '../../models/person.model';

interface NetworkResponse {
  people: Person[];
}

@Injectable({ providedIn: 'root' })
export class NetworkService {
  private readonly url = '/api/network';

  constructor(private http: HttpClient) {}

  getPeople(): Observable<Person[]> {
    return this.http.get<NetworkResponse>(this.url).pipe(map(response => response.people));
  }

  connect(id: string): Observable<Person[]> {
    return this.http.post<NetworkResponse>(`${this.url}/${id}`, {}).pipe(map(response => response.people));
  }

  remove(id: string): Observable<Person[]> {
    return this.http.delete<NetworkResponse>(`${this.url}/${id}`).pipe(map(response => response.people));
  }
}
