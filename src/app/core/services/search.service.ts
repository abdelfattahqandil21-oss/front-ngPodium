import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface PostSummary {
  id: number;
  header: string;
  content: string;
  slug: string;
  coverImg?: string;
  userName?: string;
  createdAt?: string | Date;
}

@Injectable({ providedIn: 'root' })
export class SearchService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api';

  search(q: string, limit = 5): Observable<PostSummary[]> {
    const params = new HttpParams().set('q', q).set('limit', limit);
    return this.http.get<PostSummary[]>(`${this.baseUrl}/posts/search/query`, { params });
  }
}

