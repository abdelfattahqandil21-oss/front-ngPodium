import { AsyncPipe, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal, computed } from '@angular/core';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { map, shareReplay, switchMap } from 'rxjs';

@Component({
  selector: 'app-profile-page',
  imports: [RouterLink, AsyncPipe],
  templateUrl: './profile.page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);

  readonly imageTimestamp = signal<number>(Date.now());

  readonly getImageUrlWithCache = (imgProfile: string | undefined) => {
    if (!imgProfile) return '/assets/avatar.png';
    return `${imgProfile}?t=${this.imageTimestamp()}`;
  };

  constructor() {
    // Listen for avatar updates
    this.auth.avatarUpdated.subscribe(() => {
      this.imageTimestamp.set(Date.now());
    });
  }

  readonly id$ = this.route.paramMap.pipe(
    map((p) => {
      const fromRoute = p.get('id');
      if (fromRoute) return Number(fromRoute);
      const token = this.auth.getAccessToken();
      if (!token) return 0;
      try {
        const payload = JSON.parse(atob(token.split('.')[1] || '')) || {} as any;
        return Number((payload as any)?.sub) || 0;
      } catch { return 0; }
    })
  );

  readonly profile$ = this.id$.pipe(
    switchMap((id) => this.auth.getProfileById(id)),
    shareReplay(1)
  );
}
