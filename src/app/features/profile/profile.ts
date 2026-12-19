
import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/service/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class Profile implements OnInit {
  private fb = inject(FormBuilder);
  authService = inject(AuthService);

  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly loading = signal(false);

  profileForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]]
  });

  ngOnInit(): void {
    this.authService.loadCurrentUser().subscribe(user => {
      if (user) {
        this.profileForm.patchValue({
          fullName: user.fullName,
          email: user.email
        });
      }
    });
  }

  onUpdate(): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);

    this.authService.updateProfile(this.profileForm.getRawValue())
      .subscribe({
        next: () => {
          this.successMessage.set('Profile updated successfully.');
          this.loading.set(false);
        },
        error: (error) => {
          this.errorMessage.set(error.error?.message || 'Could not update profile.');
          this.loading.set(false);
        }
      });
  }
}
