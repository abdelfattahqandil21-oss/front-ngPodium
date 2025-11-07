import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection, APP_INITIALIZER } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { primeng } from './core/providers/primeng.config';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { AuthService } from './core/services/auth.service';

// Initialize auto-refresh on app start if user is logged in
function initializeAutoRefresh(authService: AuthService) {
  return () => {
    if (authService.getRefreshToken()) {
      console.log('🔄 Auto-refresh started on app initialization');
      authService.startAutoRefresh();
    }
  };
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([authInterceptor])),
    {
      provide: APP_INITIALIZER,
      useFactory: initializeAutoRefresh,
      deps: [AuthService],
      multi: true
    },
    ...primeng
  ]
};
