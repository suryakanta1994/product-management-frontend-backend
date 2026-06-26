import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private http = inject(HttpClient);
  private apiRoot = 'http://localhost:3000/api';
  private token = '';

  setToken(token: string) {
    this.token = token;
  }

  private getHeaders() {
    let headers = new HttpHeaders();
    if (this.token) {
      headers = headers.set('Authorization', `Bearer ${this.token}`);
    }
    return headers;
  }

  register(email: string, password: string, name: string) {
    return this.http.post(`${this.apiRoot}/auth/register`, { email, password, name });
  }

  login(email: string, password: string) {
    return this.http.post(`${this.apiRoot}/auth/login`, { email, password });
  }

  getProfile() {
    return this.http.get(`${this.apiRoot}/auth/profile`, { headers: this.getHeaders() });
  }

  getCategories(search = '', page?: number, pageSize?: number) {
    let params = new HttpParams().set('search', search);
    if (page != null) {
      params = params.set('page', page.toString());
    }
    if (pageSize != null) {
      params = params.set('pageSize', pageSize.toString());
    }
    return this.http.get(`${this.apiRoot}/categories`, { params, headers: this.getHeaders() });
  }

  createCategory(name: string, description: string) {
    return this.http.post(`${this.apiRoot}/categories`, { name, description }, { headers: this.getHeaders() });
  }

  updateCategory(id: string, payload: any) {
    return this.http.put(`${this.apiRoot}/categories/${id}`, payload, { headers: this.getHeaders() });
  }

  deleteCategory(id: string) {
    return this.http.delete(`${this.apiRoot}/categories/${id}`, { headers: this.getHeaders() });
  }

  getProducts(options: { page?: number; pageSize?: number; sort?: string; search?: string; categoryName?: string }) {
    let params = new HttpParams();
    Object.entries(options).forEach(([key, value]) => {
      if (value != null && value !== '') {
        params = params.set(key, value.toString());
      }
    });
    return this.http.get(`${this.apiRoot}/products`, { params, headers: this.getHeaders() });
  }

  getProduct(id: string) {
    return this.http.get(`${this.apiRoot}/products/${id}`, { headers: this.getHeaders() });
  }

  createProduct(payload: any) {
    return this.http.post(`${this.apiRoot}/products`, payload, { headers: this.getHeaders() });
  }

  updateProduct(id: string, payload: any) {
    return this.http.put(`${this.apiRoot}/products/${id}`, payload, { headers: this.getHeaders() });
  }

  deleteProduct(id: string) {
    return this.http.delete(`${this.apiRoot}/products/${id}`, { headers: this.getHeaders() });
  }

  uploadFile(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post(`${this.apiRoot}/upload`, formData, { headers: this.getHeaders() });
  }

  exportProducts(format: 'csv' | 'xlsx') {
    const params = new HttpParams().set('format', format);
    return this.http.get(`${this.apiRoot}/reports`, { params, responseType: 'blob', headers: this.getHeaders() });
  }
}
