import { Component, inject, input, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ExpenseService } from '../../services/expense.service';
import { CategoryService } from '../../services/category.service';
import { Expense, ExpenseInput, STATUSES } from '../../models';

@Component({
  selector: 'app-expense-detail',
  imports: [FormsModule, RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './expense-detail.html',
})
export class ExpenseDetail implements OnInit {
  private expenseService = inject(ExpenseService);
  private router = inject(Router);

  id = input.required<string>();
  private categoryService = inject(CategoryService);
  categories = signal<string[]>([]);
  statuses = STATUSES;
  expense = signal<Expense | null>(null);
  editing = signal(false);
  form!: ExpenseInput;
  newNote = '';
  error = signal('');

  ngOnInit() {
    this.categoryService.getAll().subscribe((list) => this.categories.set(list.map((c) => c.name)));
    this.expenseService.getOne(this.id()).subscribe({
      next: (data) => this.expense.set(data),
      error: () => this.error.set('Expense not found'),
    });
  }

  startEdit() {
    const e = this.expense()!;
    this.form = { description: e.description, amount: e.amount, category: e.category, status: e.status, date: e.date.slice(0, 10) };
    this.editing.set(true);
  }

  saveEdit() {
    this.expenseService.update(this.id(), this.form).subscribe({
      next: (updated) => {
        this.expense.set(updated);
        this.editing.set(false);
      },
      error: (err) => this.error.set(err.error?.error ?? 'Could not save'),
    });
  }

  changeStatus(status: string) {
    this.expenseService.updateStatus(this.id(), status).subscribe((updated) => this.expense.set(updated));
  }

  addNote() {
    if (!this.newNote.trim()) return;
    this.expenseService.addNote(this.id(), this.newNote).subscribe((updated) => {
      this.expense.set(updated);
      this.newNote = '';
    });
  }

  remove() {
    if (!confirm('Delete this expense?')) return;
    this.expenseService.delete(this.id()).subscribe(() => this.router.navigate(['/expenses']));
  }
}
