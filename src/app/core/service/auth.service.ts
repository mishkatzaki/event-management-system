
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { map, tap, catchError, finalize } from 'rxjs/operators';
import { User, UserRole } from '../../models/user.model';

interface AuthResponse {
  user: User;
  message?: string;
}

interface RegisterData {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
}

interface LoginData {
  email: string;
  password: string;
}

interface UpdateProfileData {
  fullName: string;
  email: string;
  bio: string;
  interests: string[];
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly API_URL = '/api';

  readonly currentUser = new BehaviorSubject<User | null>(null);

  private initialized = false;

  constructor(private http: HttpClient) {}

  register(data: RegisterData): Observable<void> {
    return this.http.post(
      `${this.API_URL}/auth/register`,
      data,
      { withCredentials: true }
    ).pipe(
      map(() => undefined)
    );
  }

  login(data: LoginData): Observable<User> {
    return this.http.post<AuthResponse>(
      `${this.API_URL}/auth/login`,
      data,
      { withCredentials: true }
    ).pipe(
      map(response => response.user),
      tap(user => {
        this.currentUser.next(user);
        this.initialized = true;
      })
    );
  }

  logout(): Observable<void> {
    return this.http.post(
      `${this.API_URL}/auth/logout`,
      {},
      { withCredentials: true }
    ).pipe(
      map(() => undefined),
      finalize(() => {
        this.currentUser.next(null);
        this.initialized = true;
      })
    );
  }

  loadCurrentUser(): Observable<User | null> {
    if (this.initialized) {
      return of(this.currentUser.value);
    }

    return this.http.get<AuthResponse>(
      `${this.API_URL}/auth/me`,
      { withCredentials: true }
    ).pipe(
      map(response => response.user),
      catchError(() => of(null)),
      tap(user => {
        this.currentUser.next(user);
        this.initialized = true;
      })
    );
  }

  updateProfile(data: UpdateProfileData): Observable<User> {
    return this.http.put<AuthResponse>(
      `${this.API_URL}/users/me`,
      data,
      { withCredentials: true }
    ).pipe(
      map(response => response.user),
      tap(user => this.currentUser.next(user))
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<unknown> {
    return this.http.put(
      `${this.API_URL}/users/me/password`,
      { currentPassword, newPassword },
      { withCredentials: true }
    );
  }
}
