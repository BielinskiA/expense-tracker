import { Component, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ExpenseService } from '../../services/expense.service';
import { Stats, STATUSES } from '../../models';

@Component({
  selector: 'app-stats-page',
  imports: [FormsModule, CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './stats-page.html',
})
export class StatsPage implements OnInit {
  private expenseService = inject(ExpenseService);

  statuses = STATUSES;
  month = new Date().toISOString().slice(0, 7);
  stats = signal<Stats | null>(null);

  ngOnInit() {
    this.load();
  }

  load() {
    this.expenseService.getStats(this.month).subscribe((data) => this.stats.set(data));
  }

  barWidth(total: number, budget: number | null) {
    const max = budget ?? this.stats()!.byCategory[0]?.total ?? 1;
    return Math.min((total / max) * 100, 100);
  }
}
