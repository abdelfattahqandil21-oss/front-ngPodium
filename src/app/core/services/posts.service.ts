import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, Subject, switchMap, shareReplay, startWith } from 'rxjs';

export interface PostDto {
  header: string;
  content: string;
  tags?: string[];
  slug?: string;
  coverImg?: string;
}

export interface PostModel {
  id: number;
  header: string;
  content: string;
  tags: string[];
  slug: string;
  coverImg?: string;
  userId: number;
  userName?: string;
  userImg?: string;
  createdAt: string | Date;
  updatedAt?: string | Date;
}

@Injectable({ providedIn: 'root' })
export class PostsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api/v1/posts';
  private readonly refreshPosts$ = new Subject<number | undefined>();

  list(limit?: number): Observable<PostModel[]> {
    return this.refreshPosts$.pipe(
      startWith(limit),
      switchMap((l) => {
        const params = typeof l === 'number' ? new HttpParams().set('limit', String(l)) : undefined;
        return this.http.get<PostModel[]>(`${this.apiUrl}`, { params });
      }),
      shareReplay(1)
    );
  }

  refreshPostsList(limit?: number): void {
    this.refreshPosts$.next(limit);
  }

  getBySlug(slug: string): Observable<PostModel> {
    return this.http.get<PostModel>(`${this.apiUrl}/${encodeURIComponent(slug)}`);
  }
  count(): Observable<{ total: number }> {
    return this.http.get<{ total: number }>(`${this.apiUrl}/count`);

  }

  create(dto: PostDto): Observable<PostModel> {
    return this.http.post<PostModel>(`${this.apiUrl}`, dto);
  }

  update(id: number, dto: Partial<PostDto>): Observable<PostModel> {
    return this.http.patch<PostModel>(`${this.apiUrl}/${id}`, dto);
  }

  delete(id: number): Observable<{ success: true }> {
    return this.http.delete<{ success: true }>(`${this.apiUrl}/${id}`);
  }

  uploadCover(file: File): Observable<{ url: string }> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ url: string }>(`${this.apiUrl}/upload/cover`, form);
  }

  // Fetch a page with true offset/limit
  fetchPage(offset: number, limit: number): Observable<PostModel[]> {
    const params = new HttpParams().set('offset', String(offset)).set('limit', String(limit));
    return this.http.get<PostModel[]>(`${this.apiUrl}`, { params });
  }
}
