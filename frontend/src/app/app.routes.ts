import { Routes } from '@angular/router';
import { authGuard } from './auth.guard';
import { AuthPage } from './pages/auth/auth-page';
import { ExpenseList } from './pages/expense-list/expense-list';
import { ExpenseCreate } from './pages/expense-create/expense-create';
import { ExpenseDetail } from './pages/expense-detail/expense-detail';
import { StatsPage } from './pages/stats/stats-page';
import { BudgetsPage } from './pages/budgets/budgets-page';

export const routes: Routes = [
  { path: 'login', component: AuthPage, data: { mode: 'login' } },
  { path: 'register', component: AuthPage, data: { mode: 'register' } },
  { path: 'expenses', component: ExpenseList, canActivate: [authGuard] },
  { path: 'expenses/create', component: ExpenseCreate, canActivate: [authGuard] },
  { path: 'expenses/stats', component: StatsPage, canActivate: [authGuard] },
  { path: 'expenses/:id', component: ExpenseDetail, canActivate: [authGuard] },
  { path: 'budgets', component: BudgetsPage, canActivate: [authGuard] },
  { path: '', redirectTo: 'expenses', pathMatch: 'full' },
  { path: '**', redirectTo: 'expenses' },
];
