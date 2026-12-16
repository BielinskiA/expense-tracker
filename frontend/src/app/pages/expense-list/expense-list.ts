import { Component, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ExpenseService } from '../../services/expense.service';
import { CategoryService } from '../../services/category.service';
import { FilterStateService } from '../../services/filter-state.service';
import { Expense, ExpenseFilters, STATUSES } from '../../models';

@Component({
  selector: 'app-expense-list',
  imports: [FormsModule, RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './expense-list.html',
})
export class ExpenseList implements OnInit {
  private expenseService = inject(ExpenseService);
  private filterState = inject(FilterStateService);

  private categoryService = inject(CategoryService);
  categories = signal<string[]>([]);
  statuses = STATUSES;
  filters: ExpenseFilters = { ...this.filterState.filters() };
  expenses = signal<Expense[]>([]);

  ngOnInit() {
    this.categoryService.getAll().subscribe((list) => this.categories.set(list.map((c) => c.name)));
    this.load();
  }

  load() {
    this.filterState.filters.set({ ...this.filters });
    this.expenseService.getAll(this.filters).subscribe((data) => this.expenses.set(data));
  }

  clearFilters() {
    this.filterState.reset();
    this.filters = { ...this.filterState.filters() };
    this.load();
  }

  total() {
    return this.expenses()
      .filter((e) => e.status !== 'cancelled')
      .reduce((sum, e) => sum + e.amount, 0);
  }
}
