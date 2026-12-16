import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';

const API = 'http://localhost:3000/api/auth';

interface AuthResponse {
  token: string;
  email: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  readonly email = signal<string | null>(localStorage.getItem('email'));

  get token(): string | null {
    return localStorage.getItem('token');
  }

  register(email: string, password: string) {
    return this.http.post<AuthResponse>(`${API}/register`, { email, password }).pipe(tap((r) => this.save(r)));
  }

  login(email: string, password: string) {
    return this.http.post<AuthResponse>(`${API}/login`, { email, password }).pipe(tap((r) => this.save(r)));
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('email');
    this.email.set(null);
    this.router.navigate(['/login']);
  }

  private save(response: AuthResponse) {
    localStorage.setItem('token', response.token);
    localStorage.setItem('email', response.email);
    this.email.set(response.email);
  }
}
