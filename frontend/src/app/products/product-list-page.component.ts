import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from '../api.service';
import { MessageHelper } from '../message-helper';

interface Product {
  id: number;
  name: string;
  description?: string;
  price: number;
  stock: number;
  image?: string;
  category?: { id: number; name: string };
}

@Component({
  selector: 'app-product-list-page',
  styleUrls: ['./products.styles.css'],
  template: `
    <section class="section-shell">
      <div class="section-header">
        <h2>Product List</h2>
        <p>Search, sort and export products from a dedicated page.</p>
      </div>

      <div class="page-actions">
        <label>
          Search product
          <input type="text" [(ngModel)]="search" name="searchQuery" (input)="onSearch(search)" />
        </label>
        <label>
          Category search
          <input type="text" [(ngModel)]="categorySearch" name="categorySearch" (input)="onCategorySearch(categorySearch)" />
        </label>
        <button type="button" (click)="changeSort()">Sort price {{ sort === 'asc' ? '↑' : '↓' }}</button>
        <button type="button" (click)="exportProducts('csv')">Export CSV</button>
        <button type="button" (click)="exportProducts('xlsx')">Export XLSX</button>
      </div>

      <div *ngIf="message" class="message-banner" [ngClass]="messageType">
        <span>{{ message }}</span>
        <button type="button" class="message-dismiss secondary" (click)="clearMessage()">Dismiss</button>
      </div>

      <div class="list-card product-list">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Price</th>
              <th>Category</th>
              <th>Stock</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let product of products">
              <td>{{ product.name }}</td>
              <td>{{ product.price | number:'1.2-2' }}</td>
              <td>{{ product.category?.name }}</td>
              <td>{{ product.stock }}</td>
              <td class="row-actions">
                <button type="button" class="small" (click)="navigateToEdit(product)">Edit</button>
                <button type="button" class="danger small" (click)="deleteProduct(product)">Delete</button>
              </td>
            </tr>
          </tbody>
        </table>

        <div class="pagination" *ngIf="total > 0">
          <div class="pagination-meta">Showing page {{ page }} of {{ totalPages }} ({{ total }} total)</div>

          <div class="pagination-controls">
            <button type="button" class="secondary" (click)="goToPage(page - 1)" [disabled]="page <= 1">Prev</button>

            <button
              type="button"
              *ngFor="let p of getPageNumbers()"
              class="secondary"
              (click)="goToPage(p)"
              [disabled]="p === page"
            >
              {{ p }}
            </button>

            <button type="button" class="secondary" (click)="goToPage(page + 1)" [disabled]="page >= totalPages">Next</button>
          </div>
        </div>
      </div>
    </section>
  `
})
export class ProductListPageComponent extends MessageHelper implements OnInit {
  products: Product[] = [];
  sort: 'asc' | 'desc' = 'asc';
  search = '';
  categorySearch = '';

  // Pagination
  page = 1;
  pageSize = 10;
  total = 0;
  get totalPages(): number {
    return Math.max(1, Math.ceil(this.total / this.pageSize));
  }


  constructor(private api: ApiService, private router: Router) {
    super();
  }

  ngOnInit() {
    this.loadProducts();
  }

  loadProducts() {
    this.api
      .getProducts({
        page: this.page,
        pageSize: this.pageSize,
        sort: this.sort,
        search: this.search,
        categoryName: this.categorySearch
      })
      .subscribe({
        next: (res: any) => {
          this.products = res.data;
          this.total = res.total ?? 0;
        },
        error: (err) => this.handleError(err)
      });
  }


  changeSort() {
    this.sort = this.sort === 'asc' ? 'desc' : 'asc';
    this.page = 1;
    this.loadProducts();
  }

  onSearch(value: string) {
    this.search = value;
    this.page = 1;
    this.loadProducts();
  }

  onCategorySearch(value: string) {
    this.categorySearch = value;
    this.page = 1;
    this.loadProducts();
  }

  navigateToEdit(product: Product) {
    this.router.navigate(['/products', product.id, 'edit']);
  }


  deleteProduct(product: Product) {
    if (!confirm(`Delete product "${product.name}"?`)) {
      return;
    }

    this.api.deleteProduct(product.id.toString()).subscribe({
      next: () => {

        this.setMessage('Product deleted.', 'success');
        this.loadProducts();
      },
      error: (err) => this.handleError(err)
    });
  }

  goToPage(p: number) {
    const next = Math.min(this.totalPages, Math.max(1, p));
    if (next === this.page) return;
    this.page = next;
    this.loadProducts();
  }

  // Small window around current page
  getPageNumbers(): number[] {
    const windowSize = 5;
    const half = Math.floor(windowSize / 2);

    let start = this.page - half;
    let end = this.page + half;

    if (windowSize % 2 === 0) end = this.page + half - 1;

    if (start < 1) {
      end += 1 - start;
      start = 1;
    }
    if (end > this.totalPages) {
      start -= end - this.totalPages;
      end = this.totalPages;
    }
    start = Math.max(1, start);

    const nums: number[] = [];
    for (let i = start; i <= end; i++) nums.push(i);
    return nums;
  }

  exportProducts(format: 'csv' | 'xlsx') {
    this.api.exportProducts(format).subscribe({

      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `products.${format}`;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => this.handleError(err)
    });
  }

  downloadUploadSample() {
    const url = '/sample-product-upload.csv';
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sample-product-upload.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  handleError(err: any) {
    this.showError(err);
    if (err.status === 401) {
      localStorage.removeItem('token');
      location.reload();
    }
  }
}
