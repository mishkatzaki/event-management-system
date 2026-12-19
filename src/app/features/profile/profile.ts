
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from '../../core/service/auth.service';
import { CATEGORIES } from '../../models/event.model';

@Component({
  selector: 'app-profile',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class Profile implements OnInit {
  readonly errorMessage = new BehaviorSubject('');
  readonly successMessage = new BehaviorSubject('');
  readonly loading = new BehaviorSubject(false);

  profileForm = new FormGroup({
    fullName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(3)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    bio: new FormControl('', { nonNullable: true, validators: Validators.maxLength(300) }),
    interests: new FormControl<string[]>([], { nonNullable: true })
  });

  readonly categories = CATEGORIES;
  readonly passwordMessage = new BehaviorSubject('');
  readonly passwordError = new BehaviorSubject('');

  passwordForm = new FormGroup({
    currentPassword: new FormControl('', { nonNullable: true, validators: Validators.required }),
    newPassword: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8)] })
  });

  constructor(readonly authService: AuthService) {}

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
    this.errorMessage.next('');
    this.successMessage.next('');

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.loading.next(true);

    this.authService.updateProfile(this.profileForm.getRawValue())
      .subscribe({
        next: () => {
          this.successMessage.next('Profile updated successfully.');
          this.loading.next(false);
        },
        error: (error) => {
          this.errorMessage.next(error.error?.message || 'Could not update profile.');
          this.loading.next(false);
        }
      });
  }

  onChangePassword(): void {
    this.passwordMessage.next('');
    this.passwordError.next('');
    this.passwordForm.markAllAsTouched();
    if (this.passwordForm.invalid) return;

    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    this.authService.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.passwordForm.reset();
        this.passwordMessage.next('Password changed successfully.');
      },
      error: error => this.passwordError.next(error.error?.message || 'Could not change password.')
    });
  }
}
