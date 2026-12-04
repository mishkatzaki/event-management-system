
import { Component, inject, OnInit } from '@angular/core';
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

  errorMessage = '';
  successMessage = '';
  loading = false;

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
    this.errorMessage = '';
    this.successMessage = '';

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.loading = true;

    this.authService.updateProfile(this.profileForm.getRawValue())
      .subscribe({
        next: () => {
          this.successMessage = 'Profile updated successfully.';
          this.loading = false;
        },
        error: (error) => {
          this.errorMessage =
            error.error?.message || 'Could not update profile.';
          this.loading = false;
        }
      });
  }
}
