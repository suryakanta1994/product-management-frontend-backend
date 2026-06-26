import { Component } from '@angular/core';
import { ApiService } from '../api.service';
import { MessageHelper } from '../message-helper';

interface Category {
  id: number;
  name: string;
  description?: string;
}

@Component({
  selector: 'app-category-page',
  template: `
    <section class="section-shell">
      <div class="section-header">
        <div>
          <h2>Category Manager</h2>
          <p>Create and manage categories separately from products.</p>
        </div>
        <button type="button" (click)="openCreateCategory()">Add Category</button>
      </div>

      <div class="panel category-search-panel">
        <div class="category-search-form">
          <label>
            Search category
            <input
              type="text"
              [(ngModel)]="search"
              name="categorySearch"
              (input)="onSearch(search)"
              placeholder="Search by category name"
            />
          </label>
          <button type="button" class="secondary" (click)="clearSearch()" [disabled]="!search">
            Clear
          </button>
        </div>
      </div>

      <div class="list-card">
        <div class="list-card-header">
          <h3>Categories</h3>
          <span>{{ total }} total</span>
        </div>
        <div *ngIf="message" class="message-banner" [ngClass]="messageType">
          <span>{{ message }}</span>
          <button type="button" class="message-dismiss secondary" (click)="clearMessage()">Dismiss</button>
        </div>
        <ul *ngIf="categories.length; else emptyCategories">
          <li *ngFor="let category of categories">
            <div>
              <strong>{{ category.name }}</strong>
              <small *ngIf="category.description">{{ category.description }}</small>
            </div>
            <div>
              <button type="button" class="small" (click)="editCategory(category)">Edit</button>
              <button type="button" class="danger small" (click)="deleteCategory(category)">Delete</button>
            </div>
          </li>
        </ul>
        <ng-template #emptyCategories>
          <div class="empty-state">No categories found.</div>
        </ng-template>

        <div class="pagination" *ngIf="total > 0">
          <div class="pagination-meta">Showing page {{ page }} of {{ totalPages }} ({{ total }} total)</div>
          <div class="pagination-controls">
            <button type="button" class="secondary" (click)="goToPage(page - 1)" [disabled]="page <= 1">Prev</button>
            <button
              type="button"
              class="secondary"
              *ngFor="let pageNumber of getPageNumbers()"
              [class.active-page]="pageNumber === page"
              [disabled]="pageNumber === page"
              (click)="goToPage(pageNumber)"
            >
              {{ pageNumber }}
            </button>
            <button type="button" class="secondary" (click)="goToPage(page + 1)" [disabled]="page >= totalPages">Next</button>
          </div>
        </div>
      </div>

      <div class="modal-backdrop" *ngIf="showCategoryModal" (click)="cancelCategory()">
        <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="categoryDialogTitle" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3 id="categoryDialogTitle">{{ categoryForm.id ? 'Edit Category' : 'Add Category' }}</h3>
            <button type="button" class="secondary small" (click)="cancelCategory()">Close</button>
          </div>

          <form (ngSubmit)="saveCategory()" class="panel-form-fields">
            <label>
              Name
              <input
                type="text"
                required
                [(ngModel)]="categoryForm.name"
                name="categoryName"
                placeholder="e.g. Electronics"
              />
            </label>

            <label>
              Description
              <textarea
                [(ngModel)]="categoryForm.description"
                name="categoryDescription"
                placeholder="Optional description"
              ></textarea>
            </label>

            <div class="panel-form-actions">
              <button type="submit">
                {{ categoryForm.id ? 'Update Category' : 'Create Category' }}
              </button>
              <button type="button" class="secondary" (click)="cancelCategory()">
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  `
})
export class CategoryPageComponent extends MessageHelper {
  categories: Category[] = [];
  total = 0;
  page = 1;
  pageSize = 10;
  search = '';
  showCategoryModal = false;

  categoryForm = {
    id: null as number | null,
    name: '',
    description: ''
  };

  constructor(private api: ApiService) {
    super();
    this.loadCategories();
  }

  loadCategories() {
    this.api.getCategories(this.search, this.page, this.pageSize).subscribe({
      next: (res: any) => {
        this.categories = res.data;
        this.total = res.total || 0;
        if (this.page > this.totalPages) {
          this.page = this.totalPages;
          this.loadCategories();
        }
      },
      error: (err) => this.handleError(err)
    });
  }

  get totalPages() {
    return Math.max(1, Math.ceil(this.total / this.pageSize));
  }

  openCreateCategory() {
    this.resetCategoryForm();
    this.clearMessage();
    this.showCategoryModal = true;
  }

  onSearch(value: string) {
    this.search = value;
    this.page = 1;
    this.loadCategories();
  }

  clearSearch() {
    this.search = '';
    this.page = 1;
    this.loadCategories();
  }

  goToPage(p: number) {
    const next = Math.min(this.totalPages, Math.max(1, p));
    if (next === this.page) return;
    this.page = next;
    this.loadCategories();
  }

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

  saveCategory() {
    this.clearMessage();
    if (!this.categoryForm.name.trim()) {
      this.setMessage('Category name is required.', 'error');
      return;
    }

    const payload = {
      name: this.categoryForm.name,
      description: this.categoryForm.description
    };

    const request = this.categoryForm.id
      ? this.api.updateCategory(this.categoryForm.id.toString(), payload)
      : this.api.createCategory(this.categoryForm.name, this.categoryForm.description);

    request.subscribe({
      next: () => {
        this.setMessage(this.categoryForm.id ? 'Category updated.' : 'Category created.', 'success');
        this.resetCategoryForm();
        this.showCategoryModal = false;
        this.loadCategories();
      },
      error: (err) => this.handleError(err)
    });
  }

  editCategory(category: Category) {
    this.categoryForm = {
      id: category.id,
      name: category.name,
      description: category.description || ''
    };
    this.clearMessage();
    this.showCategoryModal = true;
  }

  cancelCategory() {
    this.resetCategoryForm();
    this.clearMessage();
    this.showCategoryModal = false;
  }

  deleteCategory(category: Category) {
    if (!confirm(`Delete category "${category.name}"?`)) {
      return;
    }

    this.api.deleteCategory(category.id.toString()).subscribe({
      next: () => {
        this.setMessage('Category deleted.', 'success');
        this.loadCategories();
      },
      error: (err) => this.handleError(err)
    });
  }

  resetCategoryForm() {
    this.categoryForm = { id: null, name: '', description: '' };
  }

  handleError(err: any) {
    this.showError(err);
    if (err.status === 401) {
      localStorage.removeItem('token');
      location.reload();
    }
  }
}
