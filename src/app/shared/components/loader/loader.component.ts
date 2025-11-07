import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { LoaderService } from '../../../core/services/loader.service';

@Component({
  selector: 'app-loader',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loader.loading()) {
      <div class="fixed inset-0 z-[1003] flex items-center justify-center bg-black/90 overflow-hidden backdrop-blur-sm">
        <div class="relative w-[300px] h-[300px]">
          <!-- Outer ring - Zinc 400 -->
          <div
            class="absolute inset-0 rounded-full shadow-[0_8px_30px_0_rgba(161,161,170,0.8)] animate-[spin_2s_linear_infinite]"
          ></div>
          <!-- Middle ring - Zinc 500 -->
          <div
            class="absolute top-[10px] left-[10px] right-[10px] bottom-[10px] rounded-full shadow-[0_8px_30px_0_rgba(113,113,122,0.9)] animate-[spin_3s_linear_infinite]"
          ></div>
          <!-- Inner ring - Zinc 300 -->
          <div
            class="absolute top-[30px] left-[30px] right-[30px] bottom-[30px] rounded-full shadow-[0_8px_30px_0_rgba(212,212,216,0.7)] animate-[spin_1.5s_linear_infinite]"
          ></div>
          <!-- Glow effect -->
          <div
            class="absolute inset-0 rounded-full blur-2xl ring-16 ring-zinc-600/20 animate-[pulse_3s_ease_in_out_infinite]"
          ></div>
          <!-- Text in center -->
          <div class="absolute inset-0 flex items-center justify-center">
            <span class="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-gray-200 via-zinc-100 to-zinc-400 drop-shadow-[0_2px_20px_rgba(255,255,255,0.15)] tracking-tight select-none">
              Ng Podium
            </span>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: .8; }
    }
  `]
})
export class LoaderComponent {
  protected readonly loader = inject(LoaderService);
}
