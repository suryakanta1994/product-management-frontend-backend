import { Component, OnInit } from '@angular/core';
import { ApiService } from '../api.service';
import { MessageHelper } from '../message-helper';

interface Category {
  id: number;
  name: string;
}

@Component({
  selector: 'app-add-product-page',
  styleUrls: ['./products.styles.css'],
  template: `
    <section class="section-shell">
      <div class="section-header">
        <h2>Add Product</h2>
        <p>Create a new product using the available categories.</p>
      </div>

      <div *ngIf="message" class="message-banner" [ngClass]="messageType">
        <span>{{ message }}</span>
        <button type="button" class="message-dismiss secondary" (click)="clearMessage()">Dismiss</button>
      </div>

      <form (ngSubmit)="createProduct()" class="panel panel-form panel-form-fields">
        <label>
          Name
          <input type="text" required [(ngModel)]="productForm.name" name="productName" />
        </label>
        <label>
          Category
          <select required [(ngModel)]="productForm.categoryId" name="productCategory">
            <option value="" disabled>Select category</option>
            <option *ngFor="let category of categories" [value]="category.id">{{ category.name }}</option>
          </select>
        </label>
        <label>
          Price
          <input type="number" min="0" step="0.01" [(ngModel)]="productForm.price" name="productPrice" required />
        </label>
        <label>
          Stock
          <input type="number" min="0" [(ngModel)]="productForm.stock" name="productStock" />
        </label>
        <label>
          Image URL
          <input type="text" [(ngModel)]="productForm.image" name="productImage" />
        </label>
        <label>
          Description
          <textarea [(ngModel)]="productForm.description" name="productDescription"></textarea>
        </label>

        <div class="panel-form-actions">
          <button type="submit">Create Product</button>
          <button type="button" class="secondary" (click)="cancelProduct()">Clear</button>
        </div>
      </form>

      <div class="panel panel-form panel-form-fields" style="margin-top: 1.5rem;">
        <div class="section-header">
          <h3>Upload products from file</h3>
          <p>Use a CSV or XLSX file to create products in bulk. Download the sample file if you need the upload format.</p>
        </div>

        <label>
          Select file
          <input type="file" accept=".csv,.xlsx" (change)="onFileSelected($event)" />
        </label>

        <div *ngIf="selectedFile" class="upload-file-info">
          Selected: {{ selectedFile.name }}
        </div>
        <div *ngIf="uploadStatusMessage" class="upload-status" [ngClass]="uploadStatusType">
          {{ uploadStatusMessage }}
        </div>

        <div class="panel-form-actions">
          <button type="button" (click)="uploadProductFile()" [disabled]="!selectedFile">Upload File</button>
          <button type="button" class="secondary" (click)="downloadUploadSample()">Download sample upload file</button>
        </div>
      </div>
    </section>
  `
})
export class AddProductPageComponent extends MessageHelper implements OnInit {
  categories: Category[] = [];
  selectedFile: File | null = null;
  uploadStatusMessage = '';
  uploadStatusType: 'success' | 'error' | '' = '';

  productForm = {
    name: '',
    description: '',
    price: 0,
    categoryId: 0,
    stock: 0,
    image: ''
  };

  constructor(private api: ApiService) {
    super();
  }

  ngOnInit() {
    this.loadCategories();
  }

  loadCategories() {
    this.api.getCategories('').subscribe({
      next: (res: any) => {
        this.categories = res.data;
      },
      error: (err) => this.handleError(err)
    });
  }

  createProduct() {
    this.clearMessage();
    if (!this.productForm.name.trim() || !this.productForm.categoryId) {
      this.setMessage('Product name and category are required.', 'error');
      return;
    }

    const payload = {
      name: this.productForm.name,
      description: this.productForm.description,
      price: this.productForm.price,
      categoryId: this.productForm.categoryId,
      stock: this.productForm.stock,
      image: this.productForm.image || null
    };

    this.api.createProduct(payload).subscribe({
      next: () => {
        this.setMessage('Product created successfully.', 'success');
        this.resetProductForm();
      },
      error: (err) => this.handleError(err)
    });
  }

  cancelProduct() {
    this.resetProductForm();
    this.clearMessage();
  }

  resetProductForm() {
    this.productForm = {
      name: '',
      description: '',
      price: 0,
      categoryId: 0,
      stock: 0,
      image: ''
    };
    this.selectedFile = null;
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
    this.uploadStatusMessage = this.selectedFile ? 'File ready to upload.' : '';
    this.uploadStatusType = '';
  }

  uploadProductFile() {
    if (!this.selectedFile) {
      this.setMessage('Please select a file to upload.', 'error');
      return;
    }

    this.clearMessage();
    this.uploadStatusMessage = 'Uploading file...';
    this.uploadStatusType = '';

    this.api.uploadFile(this.selectedFile).subscribe({
      next: () => {
        this.setMessage('Upload processed successfully.', 'success');
        this.uploadStatusMessage = 'Upload completed successfully.';
        this.uploadStatusType = 'success';
        this.selectedFile = null;
      },
      error: (err) => {
        this.handleError(err);
        this.uploadStatusMessage = 'Upload failed. See error message above.';
        this.uploadStatusType = 'error';
      }
    });
  }

  downloadUploadSample() {
    // `public/` files are served from the root of the app.
    const url = '/sample-product-upload.csv';
    const filename = 'sample-product-upload.csv';

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = 'noopener';

    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  }

  handleError(err: any) {
    this.showError(err);
    if (err.status === 401) {
      localStorage.removeItem('token');
      location.reload();
    }
  }
}

