import { ChangeDetectionStrategy, Component, ElementRef, inject, ViewChild } from '@angular/core';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { AsyncPipe, DatePipe } from '@angular/common';
import { PostsService, PostModel } from '../../core/services/posts.service';
import { map, switchMap, shareReplay, tap } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { signal } from '@angular/core';


@Component({
  selector: 'ngpodium-post-detail',
  standalone: true,
  imports: [RouterLink, AsyncPipe, DatePipe],
  templateUrl: './post-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PostDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly posts = inject(PostsService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  @ViewChild('contentRef', { static: false }) contentRef?: ElementRef<HTMLElement>;

  readonly currentUserId = signal<number | null>(this.getUserIdFromToken());

  readonly post$ = this.route.paramMap.pipe(
    map(p => p.get('slug') || ''),
    switchMap(slug => this.posts.getBySlug(slug)),
    shareReplay(1)
  );

  readonly contentHtml$ = this.post$.pipe(
    map((p) => this.transformBackticksToPre(p.content)),
    tap(() => setTimeout(() => this.highlightNow(), 0))
  );

  ngAfterViewInit(): void {
    // highlight after microtask to ensure content is rendered
    queueMicrotask(() => this.highlightNow());
  }

  private ensureHljsJs(onload?: () => void) {
    const id = 'hljs-script';
    const ex = document.getElementById(id) as HTMLScriptElement | null;
    if (ex) {
      if (onload) setTimeout(onload, 0);
      return;
    }
    const script = document.createElement('script');
    script.id = id;
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js';
    script.defer = true;
    if (onload) script.onload = onload;
    document.body.appendChild(script);
  }

  // call this after post$ updates as well (template uses async pipe; use MutationObserver-like tick)
  highlightNow() {
    const host = this.contentRef?.nativeElement;
    if (!host) return;
    this.ensureHljsCss();
    this.ensureCodeBlockCss();
    const w = window as any;
    const run = () => {
      const hljs = w.hljs || w.default?.hljs;
      if (!hljs) return;
      host.querySelectorAll('pre code, pre.ql-syntax').forEach((block) => {
        try { hljs.highlightElement(block as HTMLElement); } catch {}
      });
    };
    if (w.hljs) {
      run();
    } else {
      this.ensureHljsJs(run);
    }
  }

  private ensureHljsCss() {
    const id = 'hljs-theme';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    // VS Code-like theme
    link.href = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/vs2015.min.css';
    document.head.appendChild(link);
  }

  private ensureCodeBlockCss() {
    const id = 'code-block-css';
    if (document.getElementById(id)) return;
    const style = document.createElement('style');
    style.id = id;
    style.textContent = `
      /* Code blocks */
      .prose pre, .prose pre.ql-syntax {
        background: #18181b;
        border: 1px solid #3f3f46;
        border-radius: 8px;
        padding: 16px;
        overflow-x: auto;
        white-space: pre-wrap;
        word-wrap: break-word;
        margin: 20px 0;
        font-family: 'Fira Code', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
        font-size: 13px;
        line-height: 1.8;
        color: #e4e4e7;
      }
      .prose pre code { 
        background: transparent; 
        padding: 0;
        color: inherit;
        font-size: inherit;
        white-space: pre-wrap;
        word-wrap: break-word;
      }
      
      /* Inline code */
      .prose code {
        background-color: #27272a;
        color: #fbbf24;
        padding: 3px 6px;
        border-radius: 4px;
        font-family: 'Fira Code', monospace;
        font-size: 0.9em;
      }
      .prose pre code {
        background: none;
        color: inherit;
        padding: 0;
      }
      
      /* Headings */
      .prose h1 {
        font-size: 2.25em;
        font-weight: 700;
        line-height: 1.2;
        margin: 32px 0 16px;
        color: #f4f4f5;
      }
      .prose h2 {
        font-size: 1.75em;
        font-weight: 700;
        line-height: 1.3;
        margin: 28px 0 14px;
        color: #e4e4e7;
        border-bottom: 1px solid #3f3f46;
        padding-bottom: 8px;
      }
      .prose h3 {
        font-size: 1.5em;
        font-weight: 600;
        line-height: 1.4;
        margin: 24px 0 12px;
        color: #d4d4d8;
      }
      
      /* Paragraphs */
      .prose p {
        margin: 14px 0;
        line-height: 1.75;
        color: #d4d4d8;
      }
      
      /* Links */
      .prose a {
        color: #38bdf8;
        text-decoration: underline;
        text-underline-offset: 2px;
        transition: color 0.2s;
      }
      .prose a:hover {
        color: #7dd3fc;
      }
      
      /* Lists */
      .prose ul, .prose ol {
        margin: 16px 0;
        padding-left: 28px;
      }
      .prose li {
        margin: 8px 0;
        line-height: 1.75;
        color: #d4d4d8;
      }
      .prose ul li {
        list-style-type: disc;
      }
      .prose ol li {
        list-style-type: decimal;
      }
      
      /* Bold and Italic */
      .prose strong {
        font-weight: 700;
        color: #f4f4f5;
      }
      .prose em {
        font-style: italic;
        color: #e4e4e7;
      }
      
      /* Images */
      .prose img {
        border-radius: 8px;
        margin: 24px 0;
        max-width: 100%;
        height: auto;
        border: 1px solid #3f3f46;
      }
      
      /* Blockquotes */
      .prose blockquote {
        border-left: 4px solid #3f3f46;
        padding-left: 20px;
        margin: 20px 0;
        color: #a1a1aa;
        font-style: italic;
      }
      
      /* Tables */
      .prose table {
        width: 100%;
        border-collapse: collapse;
        margin: 20px 0;
      }
      .prose th, .prose td {
        border: 1px solid #3f3f46;
        padding: 8px 12px;
        text-align: left;
      }
      .prose th {
        background: #27272a;
        font-weight: 600;
      }
      
      /* Horizontal rule */
      .prose hr {
        border: none;
        border-top: 1px solid #3f3f46;
        margin: 32px 0;
      }
    `;
    document.head.appendChild(style);
  }

  private transformBackticksToPre(html: string): string {
    const escape = (s: string) => s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return html.replace(/<p>```([a-zA-Z0-9_-]+)?<\/p>([\s\S]*?)<p>```<\/p>/g, (_m, lang, body) => {
      const text = body
        .replace(/<p>/g, '')
        .replace(/<\/p>/g, '\n')
        .replace(/<br\s*\/?>(\r?\n)?/g, '\n')
        .replace(/&nbsp;/g, ' ')
        .trim();
      const cls = lang ? ` class="language-${lang}"` : '';
      return `<pre><code${cls}>${escape(text)}</code></pre>`;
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

  onEdit(post: PostModel): void {
    // Navigate to write page with edit context (future enhancement can prefill form)
    this.router.navigate(['/write'], { queryParams: { edit: post.slug } });
  }

  onDelete(id: number): void {
    const ok = window.confirm('Are you sure you want to delete this post?');
    if (!ok) return;
    this.posts.delete(id).subscribe({
      next: () => {
        // Refresh feed and go home
        this.posts.refreshPostsList(10);
        this.router.navigate(['/']);
      }
    });
  }
}
