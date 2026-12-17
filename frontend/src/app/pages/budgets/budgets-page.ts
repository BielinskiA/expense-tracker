import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BudgetService } from '../../services/budget.service';
import { CategoryService } from '../../services/category.service';
import { Category } from '../../models';

@Component({
  selector: 'app-budgets-page',
  imports: [FormsModule],
  templateUrl: './budgets-page.html',
})
export class BudgetsPage implements OnInit {
  private budgetService = inject(BudgetService);
  private categoryService = inject(CategoryService);

  categories = signal<Category[]>([]);
  limits: Record<string, number | null> = {};
  saved = signal<Record<string, boolean>>({});
  newCategory = '';
  message = signal('');
  error = signal('');

  ngOnInit() {
    this.load();
  }

  load() {
    this.categoryService.getAll().subscribe((list) => this.categories.set(list));
    this.budgetService.getAll().subscribe((budgets) => {
      const saved: Record<string, boolean> = {};
      for (const b of budgets) {
        this.limits[b.category] = b.limit;
        saved[b.category] = true;
      }
      this.saved.set(saved);
    });
  }

  addCategory() {
    if (!this.newCategory.trim()) return;
    this.categoryService.create(this.newCategory).subscribe({
      next: (category) => {
        this.categories.update((list) => [...list, category]);
        this.show(`Category "${category.name}" added`);
        this.newCategory = '';
      },
      error: (err) => this.showError(err),
    });
  }

  deleteCategory(name: string) {
    if (!confirm(`Delete the category "${name}"?`)) return;
    this.categoryService.delete(name).subscribe({
      next: () => {
        this.categories.update((list) => list.filter((c) => c.name !== name));
        this.saved.update((s) => ({ ...s, [name]: false }));
        this.show(`Category "${name}" deleted`);
      },
      error: (err) => this.showError(err),
    });
  }

  save(category: string) {
    const limit = this.limits[category];
    if (!limit || limit <= 0) return;
    this.budgetService.save(category, limit).subscribe({
      next: () => {
        this.saved.update((s) => ({ ...s, [category]: true }));
        this.show(`Budget for ${category} saved`);
      },
      error: (err) => this.showError(err),
    });
  }

  remove(category: string) {
    this.budgetService.delete(category).subscribe(() => {
      this.limits[category] = null;
      this.saved.update((s) => ({ ...s, [category]: false }));
      this.show(`Budget for ${category} removed`);
    });
  }

  private show(text: string) {
    this.error.set('');
    this.message.set(text);
  }

  private showError(err: { error?: { error?: string } }) {
    this.message.set('');
    this.error.set(err.error?.error ?? 'Something went wrong');
  }
}
