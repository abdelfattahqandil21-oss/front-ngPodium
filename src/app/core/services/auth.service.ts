import { HttpClient } from "@angular/common/http";
import { Injectable, inject, signal } from "@angular/core";
import { EMPTY, tap, map, shareReplay, throwError, Subject, interval, Subscription } from "rxjs";

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api/v1/auth';
  private readonly avatarUpdated$ = new Subject<string>();
  private tokenRefreshSubscription?: Subscription;

  // Expose avatar updates as observable
  readonly avatarUpdated = this.avatarUpdated$.asObservable();

  loginBody = signal<{ value: string; password: string }>({ value: '', password: '' });
  registerBody = signal<{ 
    name: string;
    email: string;
    username: string;
    nickname: string;
    phone?: string;
    password: string;
    confirmPassword: string;
    imgProfile?: string;
  }>({
    name: '',
    email: '',
    username: '',
    nickname: '',
    phone: '',
    password: '',
    confirmPassword: '',
    imgProfile: ''
  });

  // =====================
  // 🔸 AUTH REQUESTS
  // =====================
  login() {
    return this.http.post<{ token: string; refreshToken?: string }>(
      `${this.apiUrl}/login`,
      this.loginBody()
    ).pipe(
      tap(res => {
        this.setAccessToken(res.token);
        if (res.refreshToken) {
          this.setRefreshToken(res.refreshToken);
        }
        this.startAutoRefresh(); // بدء التحديث التلقائي
      }),
      shareReplay(1)
    );
  }

  register() {
    return this.http.post<{ token: string; refreshToken?: string }>(
      `${this.apiUrl}/register`,
      this.registerBody()
    ).pipe(
      tap(res => {
        this.setAccessToken(res.token);
        if (res.refreshToken) {
          this.setRefreshToken(res.refreshToken);
        }
        this.startAutoRefresh(); // بدء التحديث التلقائي
      }),
      shareReplay(1)
    );
  }

  uploadProfile(file: File, username: string) {
    const form = new FormData();
    form.append('file', file);

    return this.http.post<{ message: string; url: string }>(
      `${this.apiUrl}/upload/profile/${username}`,
      form
    ).pipe(
      tap(res => this.avatarUpdated$.next(res.url)),
      map(res => res.url)
    );
  }

  notifyAvatarUpdated(url: string): void {
    this.avatarUpdated$.next(url);
  }

  logout() {
    const token = this.getAccessToken();
    return this.http.post<{ success: true }>(
      `${this.apiUrl}/logout`,
      { token }
    ).pipe(
      tap(() => {
        this.stopAutoRefresh();
        this.clearTokens();
      }),
      shareReplay(1)
    );
  }

  refreshAccessToken() {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      return throwError(() => new Error('No refresh token available'));
    }

    return this.http.post<{ accessToken: string; refreshToken: string }>(
      `${this.apiUrl}/refresh`,
      { refreshToken }
    ).pipe(
      tap(res => {
        this.setAccessToken(res.accessToken);
        this.setRefreshToken(res.refreshToken);
      }),
      shareReplay(1)
    );
  }

  // =====================
  // 🔸 AUTO REFRESH TOKEN
  // =====================
  startAutoRefresh() {
    this.stopAutoRefresh();
    console.log('⏰ Auto-refresh timer started - will refresh every 5 minutes');
    this.tokenRefreshSubscription = interval(60000 * 5).subscribe(() => {
      console.log('🔄 Auto-refreshing token...');
      if (this.getRefreshToken()) {
        this.refreshAccessToken().subscribe({
          next: () => console.log('✅ Token refreshed successfully'),
          error: (err) => console.error(' Auto refresh failed:', err)
        });
      }
    });
  }

  stopAutoRefresh() {
    if (this.tokenRefreshSubscription) {
      console.log('⏹️ Auto-refresh stopped');
      this.tokenRefreshSubscription.unsubscribe();
      this.tokenRefreshSubscription = undefined;
    }
  }

  // =====================
  // 🔸 TOKEN MANAGEMENT
  // =====================
  setAccessToken(token: string) {
    localStorage.setItem('accessToken', token);
  }

  getAccessToken() { return localStorage.getItem('accessToken') || null; }

  setRefreshToken(token: string) {
    localStorage.setItem('refreshToken', token);
  }

  getRefreshToken() { return localStorage.getItem('refreshToken') || null; }

  clearTokens() {
    localStorage.clear();
  }

  logoutLocal() {
    this.stopAutoRefresh();
    this.clearTokens();
  }

  private removeRefreshToken() {
    localStorage.removeItem('refreshToken');
  }

  // =====================
  // 🔸 PROFILE ENDPOINTS
  // =====================
  getProfileById(id: number) {
    return this.http.get<{
      message: string;
      user: {
        id: number;
        name: string;
        email: string;
        username: string;
        nickname: string;
        phone?: string;
        imgProfile?: string;
      } | null;
    }>(`${this.apiUrl}/profile/${id}`).pipe(shareReplay(1));
  }

  updateProfile(id: number, body: Partial<{
    name: string;
    email: string;
    username: string;
    nickname: string;
    phone?: string;
    imgProfile?: string;
  }>) {
    return this.http.put<{
      id: number;
      name: string;
      email: string;
      username: string;
      nickname: string;
      phone?: string;
      imgProfile?: string;
    }>(`${this.apiUrl}/profile/${id}`, body).pipe(shareReplay(1));
  }
}
