import {
  Component,
  OnInit,
  OnDestroy,
  signal,
  effect,
  ElementRef,
  ChangeDetectionStrategy,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { lowlight } from 'lowlight/lib/common';
import Heading from '@tiptap/extension-heading';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';

@Component({
  selector: 'app-rich-editor',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap gap-2 border-b border-zinc-700 pb-2 mb-3">
      <button 
        type="button" 
        [class]="getButtonClass('bold')"
        (click)="cmd('bold')">
        <strong>Bold</strong>
      </button>
      <button 
        type="button" 
        [class]="getButtonClass('italic')"
        (click)="cmd('italic')">
        <em>Italic</em>
      </button>
      <button 
        type="button" 
        [class]="getButtonClass('heading', 1)"
        (click)="addHeading(1)">
        H1
      </button>
      <button 
        type="button" 
        [class]="getButtonClass('heading', 2)"
        (click)="addHeading(2)">
        H2
      </button>
      <button 
        type="button" 
        [class]="getButtonClass('codeBlock')"
        (click)="cmd('codeBlock')"
        title="Toggle code block (Click to enter/exit code mode)">
        <code class="text-xs">{{ isCodeBlockActive() ? '✓ Code' : 'Code' }}</code>
      </button>
      <button 
        type="button" 
        [class]="getButtonClass('link')"
        (click)="addLink()">
        Link
      </button>
      <button 
        type="button" 
        class="px-2 py-1 rounded-md bg-zinc-800 text-zinc-200 hover:bg-zinc-700 transition"
        (click)="addImage()">
        Image
      </button>
    </div>

    <div #editorRef class="prose prose-invert max-w-none min-h-[350px] p-4 bg-zinc-900 text-zinc-200 rounded-xl border border-zinc-800 outline-none"></div>

    <div class="mt-3 text-xs text-zinc-500 text-right">{{ content().length }} chars</div>
  `,
  styles: [`
    .ProseMirror { outline: none; }

    /* Placeholder */
    .ProseMirror p.is-editor-empty:first-child::before {
      content: 'Write your content here... (Tip: Use the Code button above to insert code blocks)';
      color: #71717a;
      float: left;
      height: 0;
      pointer-events: none;
    }
    
    /* Active code block indicator */
    .ProseMirror pre.ProseMirror-selectednode {
      outline: 2px solid #3b82f6;
      outline-offset: 2px;
    }

    /* Code block styling */
    .ProseMirror pre {
      background-color: #18181b;
      border: 1px solid #3f3f46;
      color: #e4e4e7;
      padding: 16px;
      border-radius: 8px;
      font-family: 'Fira Code', 'Courier New', monospace;
      font-size: 13px;
      line-height: 1.8;
      overflow-x: auto;
      margin: 16px 0;
      white-space: pre-wrap;
      word-wrap: break-word;
      position: relative;
      counter-reset: line;
    }

    .ProseMirror pre::before {
      content: 'Code Block';
      position: absolute;
      top: 4px;
      right: 8px;
      font-size: 10px;
      color: #71717a;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .ProseMirror pre code {
      background: none;
      padding: 0;
      color: inherit;
      font-size: inherit;
      font-family: inherit;
      display: block;
      white-space: pre-wrap;
      word-wrap: break-word;
    }
    
    .ProseMirror pre code br {
      display: none;
    }

    .ProseMirror code {
      background-color: #27272a;
      color: #fbbf24;
      padding: 3px 6px;
      border-radius: 4px;
      font-family: 'Fira Code', 'Courier New', monospace;
      font-size: 0.9em;
    }

    /* Headings */
    .ProseMirror h1 {
      font-size: 2em;
      font-weight: bold;
      margin: 20px 0 10px;
      color: #f4f4f5;
    }

    .ProseMirror h2 {
      font-size: 1.5em;
      font-weight: bold;
      margin: 16px 0 8px;
      color: #e4e4e7;
    }

    /* Links */
    .ProseMirror a {
      color: #38bdf8;
      text-decoration: underline;
    }

    /* Paragraphs */
    .ProseMirror p {
      margin: 8px 0;
    }
  `],
})
export class RichEditorComponent implements OnInit, OnDestroy {
  @ViewChild('editorRef', { static: true }) editorRef!: ElementRef<HTMLElement>;
  private editor?: Editor;

  content = signal('');
  private updateTrigger = signal(0); // للتحديث عند تغيير الـ selection

  readonly editorEffect = effect(() => {
    // Signal watcher بدون console.log
    this.content();
  });

  ngOnInit() {
    this.editor = new Editor({
      element: this.editorRef.nativeElement,
      extensions: [
        StarterKit.configure({
          heading: false,    // منع الـ heading الافتراضي
          codeBlock: false,  // منع الـ codeBlock الافتراضي
          link: false,       // منع الـ link الافتراضي
        }),
        Heading.configure({ levels: [1, 2] }),
        CodeBlockLowlight.configure({ 
          lowlight,
          HTMLAttributes: {
            class: 'code-block-content'
          }
        }),
        Image.configure({ inline: false }),
        Link.configure({ openOnClick: true, HTMLAttributes: { class: 'text-sky-400 underline' } }),
      ],
      content: '',
      editorProps: { 
        attributes: { class: 'focus:outline-none' }
      },
      onUpdate: ({ editor }) => {
        this.content.set(editor.getHTML());
        this.updateTrigger.update(v => v + 1); // Trigger button update
      },
      onSelectionUpdate: () => {
        this.updateTrigger.update(v => v + 1); // Trigger button update on selection change
      },
    });
  }

  cmd(action: string) {
    if (!this.editor) return;
    const chain = this.editor.chain().focus();
    switch (action) {
      case 'bold': chain.toggleBold().run(); break;
      case 'italic': chain.toggleItalic().run(); break;
      case 'codeBlock': chain.toggleCodeBlock().run(); break;
    }
    this.updateTrigger.update(v => v + 1);
  }

  addHeading(level: 1 | 2) {
    this.editor?.chain().focus().toggleHeading({ level }).run();
    this.updateTrigger.update(v => v + 1);
  }

  addLink() {
    const url = prompt('Enter link:');
    if (url) {
      this.editor?.chain().focus().setLink({ href: url }).run();
      this.updateTrigger.update(v => v + 1);
    }
  }

  addImage() {
    const url = prompt('Image URL:');
    if (url) {
      this.editor?.chain().focus().setImage({ src: url }).run();
      this.updateTrigger.update(v => v + 1);
    }
  }

  setContent(html: string) {
    if (this.editor) {
      this.editor.commands.setContent(html);
      this.content.set(html);
      this.updateTrigger.update(v => v + 1);
    }
  }

  getButtonClass(format: string, level?: number): string {
    // Access updateTrigger to make this reactive
    this.updateTrigger();
    
    const baseClass = 'px-2 py-1 rounded-md transition';
    const inactiveClass = 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700';
    const activeClass = 'bg-zinc-600 text-white';

    if (!this.editor) {
      return `${baseClass} ${inactiveClass}`;
    }

    let isActive = false;
    
    if (format === 'heading' && level) {
      isActive = this.editor.isActive('heading', { level });
    } else {
      isActive = this.editor.isActive(format);
    }

    return `${baseClass} ${isActive ? activeClass : inactiveClass}`;
  }

  isCodeBlockActive(): boolean {
    this.updateTrigger();
    return this.editor?.isActive('codeBlock') || false;
  }

  ngOnDestroy() {
    this.editor?.destroy();
  }
}
