
import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/service/auth.service';
import { CATEGORIES } from '../../models/event.model';

@Component({
  selector: 'app-profile',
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
    email: ['', [Validators.required, Validators.email]],
    bio: ['', Validators.maxLength(300)],
    interests: [[] as string[]]
  });

  readonly categories = CATEGORIES;
  readonly passwordMessage = signal('');
  readonly passwordError = signal('');

  passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]]
  });

  ngOnInit(): void {
    this.authService.loadCurrentUser().subscribe(user => {
      if (user) {
        this.profileForm.patchValue({
          fullName: user.fullName,
          email: user.email,
          bio: user.bio ?? '',
          interests: user.interests ?? []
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

  onChangePassword(): void {
    this.passwordMessage.set('');
    this.passwordError.set('');
    this.passwordForm.markAllAsTouched();
    if (this.passwordForm.invalid) return;

    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    this.authService.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.passwordForm.reset();
        this.passwordMessage.set('Password changed successfully.');
      },
      error: error => this.passwordError.set(error.error?.message || 'Could not change password.')
    });
  }
}
