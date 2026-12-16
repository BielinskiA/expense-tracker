import { Injectable, effect, signal } from '@angular/core';
import { ExpenseFilters } from '../models';

const KEY = 'expenseFilters';
const DEFAULT: ExpenseFilters = { category: '', status: '', minAmount: '', maxAmount: '', from: '', to: '', sort: '-date' };

@Injectable({ providedIn: 'root' })
export class FilterStateService {
  readonly filters = signal<ExpenseFilters>({ ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') });

  constructor() {
    effect(() => localStorage.setItem(KEY, JSON.stringify(this.filters())));
  }

  reset() {
    this.filters.set({ ...DEFAULT });
  }
}
