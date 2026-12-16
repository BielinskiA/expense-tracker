import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Budget } from '../models';

const API = 'http://localhost:3000/api/budgets';

@Injectable({ providedIn: 'root' })
export class BudgetService {
  private http = inject(HttpClient);

  getAll() {
    return this.http.get<Budget[]>(API);
  }

  save(category: string, limit: number) {
    return this.http.put<Budget>(`${API}/${category}`, { limit });
  }

  delete(category: string) {
    return this.http.delete<void>(`${API}/${category}`);
  }
}
