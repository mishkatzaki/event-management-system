
import { Component } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AuthService } from '../../../core/service/auth.service';
import { UserRole } from '../../../models/user.model';

@Component({
  selector: 'app-register',
  imports: [
    AsyncPipe, ReactiveFormsModule, RouterLink,
    MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule
  ],
  templateUrl: './register.html',
  styleUrl: '../auth.css'
})
export class Register {
  readonly errorMessage = new BehaviorSubject('');
  readonly loading = new BehaviorSubject(false);

  registerForm = new FormGroup({
    fullName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(3)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8)] }),
    confirmPassword: new FormControl('', { nonNullable: true, validators: Validators.required }),
    role: new FormControl<UserRole>('Attendee', { nonNullable: true, validators: Validators.required })
  });

  constructor(private authService: AuthService, private router: Router) {}

  onSubmit(): void {
    this.errorMessage.next('');

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const values = this.registerForm.getRawValue();

    if (values.password !== values.confirmPassword) {
      this.errorMessage.next('Passwords do not match.');
      return;
    }

    this.loading.next(true);

    this.authService.register({
      fullName: values.fullName,
      email: values.email,
      password: values.password,
      role: values.role
    }).subscribe({
      next: () => {
        this.loading.next(false);
        this.router.navigate(['/login'], { queryParams: { registered: '1' } });
      },
      error: (error) => {
        this.errorMessage.next(error.error?.message || 'Registration failed. Please try again.');
        this.loading.next(false);
      }
    });
  }
}
