import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
  computed,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from "@angular/router";
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { debounceTime, distinctUntilChanged, of, shareReplay, switchMap, take } from 'rxjs';
import { SearchService, PostSummary } from '../../core/services/search.service';
import { AsyncPipe } from '@angular/common';
import { PostsService } from '../../core/services/posts.service';

@Component({
  selector: 'ngpodium-blog-header',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AsyncPipe],
  templateUrl: './blog-header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:storage)': 'onStorage($event)'
  }
})
export class BlogHeaderComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly search = inject(SearchService);
  private readonly posts = inject(PostsService);

  readonly isLoggedIn = signal<boolean>(!!this.auth.getAccessToken());
  readonly avatarUrl = signal<string>(extractAvatar(this.auth.getAccessToken()));
  readonly avatarTimestamp = signal<number>(Date.now());

  readonly avatarUrlWithCache = computed(() => {
    const url = this.avatarUrl();
    const timestamp = this.avatarTimestamp();
    return url ? `${url}?t=${timestamp}` : '/assets/avatar.png';
  });

  readonly searchControl = new FormControl<string>('');
  readonly results$ = this.searchControl.valueChanges.pipe(
    debounceTime(300),
    distinctUntilChanged(),
    switchMap((q) => (q && q.trim().length ? this.search.search(q.trim(), 5) : of([] as PostSummary[]))),
    shareReplay(1)
  );

  readonly writeOpen = signal(false);

  ngOnInit(): void {
    this.fetchAvatarFromProfile();
    // Listen for avatar updates
    this.auth.avatarUpdated.subscribe(url => {
      this.avatarUrl.set(url);
      this.avatarTimestamp.set(Date.now());
    });
  }

  onLogout(): void {
    this.auth.logout().pipe(take(1)).subscribe({
      next: () => {
        this.isLoggedIn.set(false);
        this.avatarUrl.set('');
        this.router.navigateByUrl('/login');
      }
    });
  }

  onStorage(_e: StorageEvent) {
    const token = this.auth.getAccessToken();
    this.isLoggedIn.set(!!token);
    this.avatarUrl.set(extractAvatar(token));
    if (token) this.fetchAvatarFromProfile();
  }

  onClickWrite(): void {
    if (!this.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }
    this.router.navigate(['/write']);
  }

  onWriteClosed(): void {
    this.writeOpen.set(false);
  }

  onWriteSubmitted(ev: { title: string; content: string; imageData?: string; tags: string[] }): void {
    const createPost = (coverImg?: string) => {
      this.posts.create({ header: ev.title, content: ev.content, tags: ev.tags, coverImg }).pipe(take(1)).subscribe({
        next: () => {
          this.writeOpen.set(false);
          // Refresh posts list after creating new post
          this.posts.refreshPostsList(10);
        }
      });
    };

    if (ev.imageData) {
      dataUrlToFile(ev.imageData, 'cover.png').then((file: File) => {
        this.posts.uploadCover(file).pipe(take(1)).subscribe({
          next: (res) => createPost(res.url),
          error: () => createPost(undefined)
        });
      }).catch(() => createPost(undefined));
    } else {
      createPost(undefined);
    }
  }

  private fetchAvatarFromProfile() {
    const id = this.getUserIdFromToken();
    if (!id) return;
    this.auth.getProfileById(id).pipe(take(1)).subscribe({
      next: (res) => {
        const url = res.user?.imgProfile || '';
        if (url) {
          this.avatarUrl.set(url);
          this.avatarTimestamp.set(Date.now());
        }
      },
      error: () => {}
    });
  }

  private getUserIdFromToken(): number | null {
    const token = this.auth.getAccessToken();
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1] || '')) as any;
      const sub = payload?.sub;
      return typeof sub === 'number' ? sub : Number(sub) || null;
    } catch {
      return null;
    }
  }
}

function extractAvatar(token: string | null): string {
  if (!token) return '';
  try {
    const payload = JSON.parse(atob(token.split('.')[1] || '')) as any;
    const url = payload?.imgProfile;
    return typeof url === 'string' ? url : '';
  } catch {
    return '';
  }
}

function dataUrlToFile(dataUrl: string, filename: string): Promise<File> {
  return fetch(dataUrl)
    .then((res) => res.arrayBuffer())
    .then((buf) => new File([buf], filename, { type: mimeFromDataUrl(dataUrl) }));
}

function mimeFromDataUrl(dataUrl: string): string {
  const match = /^data:(.*?);base64,/.exec(dataUrl);
  return match?.[1] || 'image/png';
}
