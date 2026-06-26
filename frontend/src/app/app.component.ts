import { Component } from '@angular/core';
import { ApiService } from './api.service';
import { MessageHelper } from './message-helper';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent extends MessageHelper {
  title = 'Product Management';

  authMode: 'login' | 'register' = 'login';
  authEmail = '';
  authPassword = '';
  authName = '';
  token = '';
  user: any = null;

  constructor(private api: ApiService) {
    super();
    const savedToken = localStorage.getItem('token');
    if (savedToken) {
      this.setToken(savedToken);
      this.loadProfile();
    }
  }

  setToken(token: string) {
    this.token = token;
    this.api.setToken(token);
    localStorage.setItem('token', token);
  }

  clearToken() {
    this.token = '';
    this.user = null;
    this.api.setToken('');
    localStorage.removeItem('token');
  }

  loadProfile() {
    this.api.getProfile().subscribe({
      next: (res: any) => {
        this.user = res.data;
      },
      error: () => {
        this.logout();
      }
    });
  }

  login() {
    this.clearMessage();
    this.api.login(this.authEmail, this.authPassword).subscribe({
      next: (res: any) => {
        this.setToken(res.token);
        this.user = res.data;
        this.setMessage('Login successful', 'success');
        this.resetAuthForm();
      },
      error: (err) => this.handleError(err)
    });
  }

  register() {
    this.clearMessage();
    this.api.register(this.authEmail, this.authPassword, this.authName).subscribe({
      next: (res: any) => {
        this.setToken(res.token);
        this.user = res.data;
        this.setMessage('Registration successful', 'success');
        this.resetAuthForm();
      },
      error: (err) => this.handleError(err)
    });
  }

  logout() {
    this.clearToken();
    this.setMessage('Logged out successfully.', 'success');
  }

  resetAuthForm() {
    this.authEmail = '';
    this.authPassword = '';
    this.authName = '';
  }

  handleError(err: any) {
    console.error(err);
    this.showError(err);
    if (err.status === 401) {
      this.logout();
    }
  }
}
