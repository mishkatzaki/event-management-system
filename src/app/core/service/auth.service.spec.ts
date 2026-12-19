import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { User } from '../../models/user.model';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  const apiUrl = '/api';

  const testUser: User = {
    id: 'user-1',
    fullName: 'Test User',
    email: 'test@example.com',
    role: 'Attendee'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('registers a user and sends credentials with the request', () => {
    const registrationData = {
      fullName: 'Test User',
      email: 'test@example.com',
      password: 'password123',
      role: 'Attendee' as const
    };

    service.register(registrationData).subscribe();

    const request = http.expectOne(`${apiUrl}/auth/register`);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(registrationData);
    expect(request.request.withCredentials).toBe(true);

    request.flush({ message: 'Registered successfully' });
  });

  it('logs in and updates the current user and login state', () => {
    service.login({
      email: testUser.email,
      password: 'password123'
    }).subscribe(user => {
      expect(user).toEqual(testUser);
    });

    const request = http.expectOne(`${apiUrl}/auth/login`);

    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);

    request.flush({ user: testUser });

    expect(service.currentUser()).toEqual(testUser);
    expect(service.isLoggedIn()).toBe(true);
  });

  it('does not create a logged-in state when login fails', () => {
    service.login({
      email: testUser.email,
      password: 'wrong-password'
    }).subscribe({
      error: error => {
        expect(error.status).toBe(401);
      }
    });

    const request = http.expectOne(`${apiUrl}/auth/login`);

    expect(request.request.withCredentials).toBe(true);

    request.flush(
      { message: 'Invalid credentials' },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(service.currentUser()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
  });

  it('restores the current user from the existing session', () => {
    service.loadCurrentUser().subscribe(user => {
      expect(user).toEqual(testUser);
    });

    const request = http.expectOne(`${apiUrl}/auth/me`);

    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush({ user: testUser });

    expect(service.currentUser()).toEqual(testUser);
    expect(service.isLoggedIn()).toBe(true);
  });

  it('returns null when there is no authenticated session', () => {
    service.loadCurrentUser().subscribe(user => {
      expect(user).toBeNull();
    });

    const request = http.expectOne(`${apiUrl}/auth/me`);

    expect(request.request.withCredentials).toBe(true);

    request.flush(
      { message: 'Unauthorized' },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(service.currentUser()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
  });

  it('does not repeat session restoration after initialization', () => {
    service.loadCurrentUser().subscribe();

    http.expectOne(`${apiUrl}/auth/me`).flush({ user: testUser });

    service.loadCurrentUser().subscribe(user => {
      expect(user).toEqual(testUser);
    });

    http.expectNone(`${apiUrl}/auth/me`);
  });

  it('clears the local session when logout succeeds', () => {
    service.login({
      email: testUser.email,
      password: 'password123'
    }).subscribe();

    http.expectOne(`${apiUrl}/auth/login`).flush({ user: testUser });

    expect(service.isLoggedIn()).toBe(true);

    service.logout().subscribe();

    const request = http.expectOne(`${apiUrl}/auth/logout`);

    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);

    request.flush({ message: 'Logged out' });

    expect(service.currentUser()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
  });

  it('clears the local session even if the logout request fails', () => {
    service.login({
      email: testUser.email,
      password: 'password123'
    }).subscribe();

    http.expectOne(`${apiUrl}/auth/login`).flush({ user: testUser });

    service.logout().subscribe({
      error: error => {
        expect(error.status).toBe(0);
      }
    });

    const request = http.expectOne(`${apiUrl}/auth/logout`);

    request.error(new ProgressEvent('error'));

    expect(service.currentUser()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
  });

  it('updates the current user after a successful profile update', () => {
    service.login({
      email: testUser.email,
      password: 'password123'
    }).subscribe();

    http.expectOne(`${apiUrl}/auth/login`).flush({ user: testUser });

    const updatedUser: User = {
      ...testUser,
      fullName: 'Updated User',
      email: 'updated@example.com'
    };

    service.updateProfile({
      fullName: updatedUser.fullName,
      email: updatedUser.email,
      bio: '',
      interests: []
    }).subscribe(user => {
      expect(user).toEqual(updatedUser);
    });

    const request = http.expectOne(`${apiUrl}/users/me`);

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      fullName: 'Updated User',
      email: 'updated@example.com',
      bio: '',
      interests: []
    });
    expect(request.request.withCredentials).toBe(true);

    request.flush({ user: updatedUser });

    expect(service.currentUser()).toEqual(updatedUser);
    expect(service.isLoggedIn()).toBe(true);
  });
});
