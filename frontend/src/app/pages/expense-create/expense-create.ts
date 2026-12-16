import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ExpenseService } from '../../services/expense.service';
import { CategoryService } from '../../services/category.service';
import { ExpenseInput, STATUSES } from '../../models';

@Component({
  selector: 'app-expense-create',
  imports: [FormsModule, RouterLink],
  templateUrl: './expense-create.html',
})
export class ExpenseCreate implements OnInit {
  private expenseService = inject(ExpenseService);
  private router = inject(Router);

  private categoryService = inject(CategoryService);
  categories = signal<string[]>([]);
  statuses = STATUSES;
  expense: ExpenseInput = {
    description: '',
    amount: 0,
    category: '',
    status: 'paid',
    date: new Date().toISOString().slice(0, 10),
  };
  error = signal('');

  ngOnInit() {
    this.categoryService.getAll().subscribe((list) => {
      this.categories.set(list.map((c) => c.name));
      this.expense.category = list[0]?.name ?? '';
    });
  }

  save() {
    this.expenseService.create(this.expense).subscribe({
      next: (created) => this.router.navigate(['/expenses', created._id]),
      error: (err) => this.error.set(err.error?.error ?? 'Could not save'),
    });
  }
}
