import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Category } from '../models';

const API = 'http://localhost:3000/api/categories';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private http = inject(HttpClient);

  getAll() {
    return this.http.get<Category[]>(API);
  }

  create(name: string) {
    return this.http.post<Category>(API, { name });
  }

  delete(name: string) {
    return this.http.delete<void>(`${API}/${encodeURIComponent(name)}`);
  }
}
