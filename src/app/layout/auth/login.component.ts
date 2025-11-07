import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';
import { take } from 'rxjs';

@Component({
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  private readonly authSVC = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  loginForm = this.fb.group({
    value: ['', Validators.required],
    password: ['', Validators.required],
  });

  readonly submitted = signal(false);
  readonly errorMessage = signal<string>('');

  onLogin(): void {
    if (this.loginForm.invalid) return;

    const { value, password } = this.loginForm.value;
    this.authSVC.loginBody.set({ value: value ?? '', password: password ?? '' });

    this.submitted.set(true);
    this.errorMessage.set('');

    this.authSVC.login()
      .pipe(take(1))
      .subscribe({
        next: () => this.router.navigateByUrl('/'),
        error: (err: unknown) => {
          const e = err as HttpErrorResponse;
          const msg =
            (e?.error && (e.error.message || e.error)) ||
            e.message ||
            'Login failed';
          this.errorMessage.set(typeof msg === 'string' ? msg : 'Login failed');
          this.submitted.set(false);
        },
      });
  }
}
