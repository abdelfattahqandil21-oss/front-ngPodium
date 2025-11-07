import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { take } from 'rxjs';

@Component({
  selector: 'app-register',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterComponent {
  private readonly authSVC = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly submitted = signal(false);
  readonly errorMessage = signal<string>('');
  readonly previewUrl = signal<string>('');

  private static readonly passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

  registerForm = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    username: ['', Validators.required],
    nickname: ['', Validators.required],
    phone: [''],
    password: ['', [Validators.required, Validators.pattern(RegisterComponent.passwordPattern)]],
    confirmPassword: ['', Validators.required],
    imgProfile: [''],
  });

  onRegister(): void {
    if (this.registerForm.invalid) return;
    const { password, confirmPassword } = this.registerForm.value;
    if ((password ?? '') !== (confirmPassword ?? '')) {
      this.registerForm.get('confirmPassword')?.setErrors({ mismatch: true });
      return;
    }

    const { name, email, username, nickname, phone, imgProfile } = this.registerForm.value;
    this.authSVC.registerBody.set({
      name: name ?? '',
      email: email ?? '',
      username: username ?? '',
      nickname: nickname ?? '',
      phone: phone ?? '',
      imgProfile: imgProfile ?? '',
      password: password ?? '',
      confirmPassword: confirmPassword ?? '',
    });
    this.submitted.set(true);
    this.errorMessage.set('');
    this.authSVC
      .register()
      .pipe(take(1))
      .subscribe({
        next: () => this.router.navigateByUrl('/'),
        error: (err: unknown) => {
          const e = err as HttpErrorResponse;
          const msg = (e?.error && (e.error.message || e.error)) || e.message || 'Registration failed';
          this.errorMessage.set(typeof msg === 'string' ? msg : 'Registration failed');
        },
      });
  }

  onFileSelected(file: File | null): void {
    if (!file) return;
    const prev = this.previewUrl();
    if (prev) URL.revokeObjectURL(prev);
    this.previewUrl.set(URL.createObjectURL(file));
    const username = this.registerForm.get('username')?.value;
    if (!username) {
      this.errorMessage.set('Please enter a username first');
      return;
    }
    this.authSVC.uploadProfile(file, username).subscribe({
      next: (url) => {
        this.registerForm.patchValue({ imgProfile: url });
      },
      error: () => {
        this.errorMessage.set('Failed to upload profile image');
      }
    });
  }
  
}
