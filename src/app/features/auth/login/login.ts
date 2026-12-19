
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/service/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly errorMessage = signal('');
  readonly loading = signal(false);

  readonly successMessage = signal(
    this.route.snapshot.queryParamMap.get('registered') === '1'
      ? 'Account created successfully. You can now log in.'
      : ''
  );

  loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  onSubmit(): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);

    this.authService.login(this.loginForm.getRawValue()).subscribe({
      next: () => {
        this.loading.set(false);

        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

        const safeReturnUrl = returnUrl &&
          /^\/(dashboard|reviews|bookings(?:\/[^/?#]+)?|events\/[^/?#]+\/book)(?:\?[^#]*)?$/.test(returnUrl);

        this.router.navigateByUrl(
          safeReturnUrl ? returnUrl : '/profile'
        );
      },
      error: (error) => {
        this.loading.set(false);
        this.errorMessage.set(error.error?.message || 'Invalid email or password.');
      }
    });
  }
}
