
import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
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
  private http = inject(HttpClient);

  private readonly API_URL = '/api';

  private userSignal = signal<User | null>(null);

  readonly currentUser = this.userSignal.asReadonly();
  readonly isLoggedIn = computed(() => this.userSignal() !== null);

  private initialized = false;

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
        this.userSignal.set(user);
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
        this.userSignal.set(null);
        this.initialized = true;
      })
    );
  }

  loadCurrentUser(): Observable<User | null> {
    if (this.initialized) {
      return of(this.userSignal());
    }

    return this.http.get<AuthResponse>(
      `${this.API_URL}/auth/me`,
      { withCredentials: true }
    ).pipe(
      map(response => response.user),
      catchError(() => of(null)),
      tap(user => {
        this.userSignal.set(user);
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
      tap(user => this.userSignal.set(user))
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
