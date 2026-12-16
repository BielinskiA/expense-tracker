import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Expense, ExpenseFilters, ExpenseInput, Stats } from '../models';

const API = 'http://localhost:3000/api/expenses';

@Injectable({ providedIn: 'root' })
export class ExpenseService {
  private http = inject(HttpClient);

  getAll(filters: ExpenseFilters) {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value) params = params.set(key, value);
    }
    return this.http.get<Expense[]>(API, { params });
  }

  getOne(id: string) {
    return this.http.get<Expense>(`${API}/${id}`);
  }

  create(data: ExpenseInput) {
    return this.http.post<Expense>(API, data);
  }

  update(id: string, changes: Partial<ExpenseInput>) {
    return this.http.patch<Expense>(`${API}/${id}`, changes);
  }

  updateStatus(id: string, status: string) {
    return this.http.patch<Expense>(`${API}/${id}/status`, { status });
  }

  addNote(id: string, note: string) {
    return this.http.patch<Expense>(`${API}/${id}/notes`, { note });
  }

  delete(id: string) {
    return this.http.delete<void>(`${API}/${id}`);
  }

  getStats(month?: string) {
    const params = month ? new HttpParams().set('month', month) : undefined;
    return this.http.get<Stats>(`${API}/stats`, { params });
  }
}
