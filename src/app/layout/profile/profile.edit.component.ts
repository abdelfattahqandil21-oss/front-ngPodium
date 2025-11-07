import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { take } from 'rxjs/operators';

@Component({
  selector: 'app-profile-edit',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './profile.edit.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileEditComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly previewUrl = signal<string>('');
  private userId: number | null = null;

  form = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    username: ['', Validators.required],
    nickname: [''],
    phone: [''],
    imgProfile: [''],
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.userId = idParam ? Number(idParam) : this.getUserIdFromToken();
    if (!this.userId) return;
    this.loading.set(true);
    this.auth.getProfileById(this.userId).pipe(take(1)).subscribe({
      next: (res) => {
        if (res.user) {
          // patch values making sure to coerce nulls to empty strings
          const u = res.user as any;
          this.form.patchValue({
            name: u.name ?? '',
            email: u.email ?? '',
            username: u.username ?? '',
            nickname: u.nickname ?? '',
            phone: u.phone ?? '',
            imgProfile: u.imgProfile ?? '',
          });
          this.previewUrl.set(u.imgProfile ?? '');
        }
        this.loading.set(false);
      },
      error: (e: unknown) => {
        const msg = (e as any)?.error?.message || (e as any)?.message || 'Failed to load profile';
        this.errorMessage.set(msg);
        this.loading.set(false);
      }
    });
  }

  onFileSelected(file: File | null) {
    if (!file) return;
    this.previewUrl.set(URL.createObjectURL(file));
    const username = this.form.get('username')?.value;
    if (!username) {
      this.errorMessage.set('Please enter a username first');
      return;
    }
    this.auth.uploadProfile(file, username).pipe(take(1)).subscribe({
      next: (url) => this.form.patchValue({ imgProfile: url }),
      error: () => this.errorMessage.set('Failed to upload profile image')
    });
  }

  onSubmit() {
    if (this.form.invalid || !this.userId) return;
    this.loading.set(true);
    this.errorMessage.set('');
    const raw = this.form.getRawValue();
    const body: Partial<{
      name: string;
      email: string;
      username: string;
      nickname: string;
      phone?: string;
      imgProfile?: string;
    }> = { ...raw } as any;
    Object.keys(body).forEach((k) => {
      const key = k as keyof typeof body;
      if (body[key] == null) delete body[key];
    });

    this.auth.updateProfile(this.userId, body).pipe(take(1)).subscribe({
      next: () => {
        this.loading.set(false);
        // Notify avatar update if image changed
        if (body.imgProfile) {
          this.auth.notifyAvatarUpdated(body.imgProfile);
        }
        this.router.navigate(['/profile', this.userId]);
      },
      error: (e: unknown) => {
        const msg = (e as any)?.error?.message || (e as any)?.message || 'Update failed';
        this.errorMessage.set(msg);
        this.loading.set(false);
      }
    });
  }

  private getUserIdFromToken(): number | null {
    const token = this.auth.getAccessToken();
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1] || '')) || {};
      const sub = (payload as any)?.sub;
      return typeof sub === 'number' ? sub : Number(sub) || null;
    } catch {
      return null;
    }
  }
}
