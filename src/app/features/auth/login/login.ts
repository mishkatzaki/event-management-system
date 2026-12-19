
import { Component } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../../../core/service/auth.service';

@Component({
  selector: 'app-login',
  imports: [
    AsyncPipe, ReactiveFormsModule, RouterLink,
    MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule
  ],
  templateUrl: './login.html',
  styleUrl: '../auth.css'
})
export class Login {
  readonly errorMessage = new BehaviorSubject('');
  readonly successMessage = new BehaviorSubject('');
  readonly loading = new BehaviorSubject(false);

  loginForm = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: Validators.required })
  });

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    if (route.snapshot.queryParamMap.get('registered') === '1') {
      this.successMessage.next('Account created successfully. You can now log in.');
    }
  }

  onSubmit(): void {
    this.errorMessage.next('');
    this.successMessage.next('');

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.next(true);

    this.authService.login(this.loginForm.getRawValue()).subscribe({
      next: () => {
        this.loading.next(false);

        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        this.router.navigateByUrl(returnUrl?.startsWith('/') ? returnUrl : '/profile');
      },
      error: (error) => {
        this.loading.next(false);
        this.errorMessage.next(error.error?.message || 'Invalid email or password.');
      }
    });
  }
}
