import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoaderService {
  private activeRequests = signal(0);
  private showTimestamp: number | null = null;
  private readonly MIN_DISPLAY_TIME = 1000; // 1 seconds
  
  // Expose loading state
  readonly loading = signal(false);

  show() {
    this.activeRequests.update(count => count + 1);
    
    // Record timestamp when loader first shows
    if (!this.loading()) {
      this.showTimestamp = Date.now();
      this.loading.set(true);
    }
  }

  hide() {
    this.activeRequests.update(count => Math.max(0, count - 1));
    
    // Only hide when all requests are done
    if (this.activeRequests() === 0) {
      this.hideWithMinimumTime();
    }
  }

  private hideWithMinimumTime() {
    if (!this.showTimestamp) {
      this.loading.set(false);
      return;
    }

    const elapsedTime = Date.now() - this.showTimestamp;
    const remainingTime = Math.max(0, this.MIN_DISPLAY_TIME - elapsedTime);

    setTimeout(() => {
      this.loading.set(false);
      this.showTimestamp = null;
    }, remainingTime);
  }

  forceHide() {
    this.activeRequests.set(0);
    this.loading.set(false);
    this.showTimestamp = null;
  }
}
