import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-auth-page',
  imports: [FormsModule, RouterLink],
  templateUrl: './auth-page.html',
})
export class AuthPage {
  private auth = inject(AuthService);
  private router = inject(Router);

  mode = input<'login' | 'register'>('login');
  email = '';
  password = '';
  error = signal('');

  submit() {
    const request = this.mode() === 'login'
      ? this.auth.login(this.email, this.password)
      : this.auth.register(this.email, this.password);

    request.subscribe({
      next: () => this.router.navigate(['/expenses']),
      error: (err) => this.error.set(err.error?.error ?? 'Something went wrong'),
    });
  }
}
