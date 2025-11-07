import { DatePipe, SlicePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, ViewChild, inject, signal, OnDestroy, AfterViewInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PostsService, PostModel } from '../../core/services/posts.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'ngpodium-blog-feed',
  imports: [SlicePipe, RouterLink, DatePipe],
  templateUrl: './blog-feed.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BlogFeedComponent implements AfterViewInit, OnDestroy {
  private readonly postsSvc = inject(PostsService);
  private readonly auth = inject(AuthService);
  // Accumulated posts list
  readonly posts = signal<PostModel[]>([]);
  private readonly offset = signal(0);
  private readonly limit = signal(5);
  readonly loading = signal(false);
  readonly done = signal(false);
  readonly avatarTimestamp = signal<number>(Date.now());
  

  @ViewChild('infiniteSentinel') private sentinel?: ElementRef<HTMLDivElement>;
  private observer?: IntersectionObserver;

  constructor() {
    // Listen for avatar updates
    this.auth.avatarUpdated.subscribe(() => {
      this.avatarTimestamp.set(Date.now());
    });
  }

  ngAfterViewInit(): void {
    // Initial page
    this.loadNext();

    if (this.sentinel) {
      this.observer = new IntersectionObserver((entries) => {
        const entry = entries[0];
        if (entry.isIntersecting && !this.loading() && !this.done()) {
          this.loadNext();
        }
      }, { root: null, rootMargin: '0px', threshold: 0.1 });
      this.observer.observe(this.sentinel.nativeElement);
    }
  }

  ngOnDestroy(): void {
    if (this.observer && this.sentinel) {
      this.observer.unobserve(this.sentinel.nativeElement);
      this.observer.disconnect();
    }
  }

  getPostAuthorImage(img: string | undefined): string {
    const timestamp = this.avatarTimestamp();
    if (!img) return '/assets/avatar.png';
    return img.startsWith('/uploads/') 
      ? `http://localhost:3000${img}?t=${timestamp}`
      : img;
  }

  stripHtml(html: string): string {
    // Remove HTML tags and decode entities
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  }

  private loadNext(): void {
    const currentOffset = this.offset();
    const pageSize = this.limit();
    this.loading.set(true);
    this.postsSvc.fetchPage(currentOffset, pageSize).subscribe({
      next: (data) => {
        if (!data || data.length === 0) {
          this.done.set(true);
        } else {
          this.posts.update(prev => [...prev, ...data]);
          this.offset.update(v => v + data.length);
          // If returned fewer than requested, we've hit the end
          if (data.length < pageSize) {
            this.done.set(true);
          }
        }
        this.loading.set(false);
        if (this.done() && this.observer && this.sentinel) {
          this.observer.unobserve(this.sentinel.nativeElement);
          this.observer.disconnect();
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }
}



