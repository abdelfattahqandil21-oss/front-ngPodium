import { ChangeDetectionStrategy, Component, inject, ViewChild, signal, AfterViewInit, effect } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { UploadService } from '../../core/services/upload.service';
import { PostsService, PostModel } from '../../core/services/posts.service';
import { CommonModule } from '@angular/common';
import { take } from 'rxjs';
import { RichEditorComponent } from '../../shared/components/rich-editor/rich-editor.component';

@Component({
  selector: 'ngpodium-write-post-page',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, RichEditorComponent],
  template: `
    <div class="min-h-screen bg-[#0c0c0f] text-white p-6">
      <div class="max-w-4xl mx-auto">
        <!-- Header -->
        <div class="flex items-center justify-between mb-8">
          <h1 class="text-3xl font-bold">{{ editingPost() ? 'Edit Post' : 'Write a new post' }}</h1>
          <button type="button" (click)="goBack()" class="text-[#a1a1a1] hover:text-white text-2xl">✕</button>
        </div>

        <!-- Form -->
        <form [formGroup]="form" (submit)="onSubmit()" class="space-y-8">
          <!-- Title -->
          <div>
            <label class="block mb-2 text-sm font-medium text-[#d4d4d8]">Title</label>
            <input
              formControlName="title"
              class="w-full px-4 py-3 border border-[rgba(255,255,255,0.1)] bg-[#18181b] text-[#e4e4e7] rounded-md text-base outline-none focus:border-[#4a9eff]"
              placeholder="Post title"
            />
          </div>

          <!-- Rich Editor -->
          <div>
            <label class="block mb-2 text-sm font-medium text-[#d4d4d8]">Content</label>
            <app-rich-editor #richEditor></app-rich-editor>
          </div>

          <!-- Cover Image -->
          <div>
            <label class="block mb-2 text-sm font-medium text-[#d4d4d8]">Cover Image</label>
            <div class="border border-[rgba(255,255,255,0.1)] bg-black/20 p-4 rounded-lg">
              <input type="file" accept="image/*" (change)="onFileSelected($event)" class="text-sm text-[#d4d4d8]" />
              @if (previewUrl()) {
                <div class="mt-4 flex items-center gap-4">
                  <img
                    [src]="previewUrl()"
                    alt="Cover preview"
                    class="h-24 w-40 rounded-md border border-[rgba(255,255,255,0.1)] object-cover"
                  />
                  <button
                    type="button"
                    (click)="clearImage()"
                    class="border border-[rgba(255,255,255,0.1)] text-[#d4d4d8] px-3 py-1 rounded-md text-xs hover:bg-[#1c1c1f]"
                  >
                    Remove
                  </button>
                </div>
              }
            </div>
          </div>

          <!-- Tags -->
          <div>
            <label class="block mb-2 text-sm font-medium text-[#d4d4d8]">Tags (comma separated)</label>
            <input
              formControlName="tags"
              class="w-full px-4 py-3 border border-[rgba(255,255,255,0.1)] bg-[#18181b] text-[#e4e4e7] rounded-md text-base outline-none focus:border-[#4a9eff]"
              placeholder="angular, signals, typescript"
            />
          </div>

          <!-- Footer -->
          <div class="flex items-center justify-end gap-3 pt-4 border-t border-[rgba(255,255,255,0.1)]">
            <button type="button" (click)="goBack()" class="border border-[rgba(255,255,255,0.1)] text-[#d4d4d8] px-6 py-2 rounded-md text-base hover:bg-[#1c1c1f]">
              Cancel
            </button>
            <button type="submit" class="border-none bg-[rgba(255,255,255,0.9)] text-black px-6 py-2 rounded-md text-base font-semibold hover:bg-white">
              {{ editingPost() ? 'Update' : 'Publish' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WritePostPageComponent implements AfterViewInit {
  private readonly fb = inject(FormBuilder);
  private readonly upload = inject(UploadService);
  private readonly posts = inject(PostsService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  @ViewChild('richEditor') richEditor?: RichEditorComponent;

  readonly previewUrl = signal<string | null>(null);
  readonly editingPost = signal<PostModel | null>(null);
  private editorReady = signal(false);

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    content: ['', [Validators.required, Validators.minLength(10)]],
    imageData: [''],
    tags: ['']
  });

  // Effect to load content when both editor is ready and post is loaded
  private readonly loadContentEffect = effect(() => {
    const post = this.editingPost();
    const ready = this.editorReady();
    
    if (post && ready && this.richEditor) {
      this.richEditor.setContent(post.content);
    }
  });

  constructor() {
    // Check edit mode
    this.route.queryParamMap.pipe(take(1)).subscribe((pm) => {
      const slug = pm.get('edit');
      if (!slug) return;
      this.posts.getBySlug(slug).pipe(take(1)).subscribe((post) => {
        this.editingPost.set(post);
        this.form.controls.title.setValue(post.header);
        this.form.controls.content.setValue(post.content);
        this.form.controls.tags.setValue((post.tags || []).join(', '));
        if (post.coverImg) this.previewUrl.set(post.coverImg);
      });
    });
  }

  ngAfterViewInit() {
    // Mark editor as ready
    this.editorReady.set(true);
  }

  onSubmit() {
    if (this.richEditor) {
      this.form.controls.content.setValue(this.richEditor.content());
    }

    if (this.form.valid) {
      const raw = this.form.getRawValue();
      const tags = raw.tags.split(',').map(t => t.trim()).filter(t => t.length > 0);

      const editing = this.editingPost();

      const savePost = (coverImg?: string) => {
        const action$ = editing
          ? this.posts.update(editing.id, { header: raw.title, content: raw.content, tags, coverImg })
          : this.posts.create({ header: raw.title, content: raw.content, tags, coverImg });

        action$.pipe(take(1)).subscribe({
          next: () => this.router.navigate(editing ? ['/posts', editing.slug] : ['/'])
        });
      };

      if (raw.imageData) {
        this.dataUrlToFile(raw.imageData, 'cover.png')
          .then(file => this.posts.uploadCover(file).pipe(take(1)).subscribe({ next: res => savePost(res.url), error: () => savePost() }))
          .catch(() => savePost());
      } else {
        savePost();
      }
    }
  }

  goBack() {
    this.router.navigate(['/']);
  }

  onFileSelected(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      this.form.controls.imageData.setValue(dataUrl);
      this.previewUrl.set(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  clearImage(): void {
    this.form.controls.imageData.setValue('');
    this.previewUrl.set(null);
  }

  private dataUrlToFile(dataUrl: string, filename: string): Promise<File> {
    return fetch(dataUrl).then(res => res.arrayBuffer()).then(buf => new File([buf], filename, { type: 'image/png' }));
  }
}
