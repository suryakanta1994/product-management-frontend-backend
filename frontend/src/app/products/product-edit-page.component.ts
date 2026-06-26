import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../api.service';
import { MessageHelper } from '../message-helper';

interface Category {
  id: number;
  name: string;
}

interface Product {
  id: number;
  name: string;
  description?: string;
  price: number;
  stock: number;
  image?: string;
  categoryId: number;
  category?: { id: number; name: string };
}

@Component({
  styleUrls: ['./products.styles.css'],
  selector: 'app-product-edit-page',
  template: `
    <section class="section-shell">
      <div class="section-header">
        <h2>Edit Product</h2>
        <p>Update details for the selected product.</p>
      </div>

      <div *ngIf="message" class="message-banner" [ngClass]="messageType">
        <span>{{ message }}</span>
        <button type="button" class="message-dismiss secondary" (click)="clearMessage()">Dismiss</button>
      </div>

      <form *ngIf="product" (ngSubmit)="updateProduct()" class="panel panel-form panel-form-fields">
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
          <button type="submit">Update Product</button>
          <button type="button" class="secondary" (click)="cancel()">Cancel</button>
        </div>
      </form>

      <div *ngIf="!product" class="message-banner">Loading product details...</div>
    </section>
  `
})
export class ProductEditPageComponent extends MessageHelper implements OnInit {
  product: Product | null = null;
  categories: Category[] = [];
  productForm = {
    name: '',
    description: '',
    price: 0,
    stock: 0,
    image: '',
    categoryId: 0
  };

  constructor(
    private api: ApiService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    super();
  }

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.message = 'Invalid product id.';
      return;
    }

    this.loadProduct(id);
    this.loadCategories();
  }

  loadProduct(id: string) {
    this.api.getProduct(id).subscribe({
      next: (res: any) => {
        const product = res.data as Product;
        this.product = product;
        this.productForm = {
          name: product.name,
          description: product.description || '',
          price: product.price,
          stock: product.stock,
          image: product.image || '',
          categoryId: product.category?.id || product.categoryId
        };
      },
      error: (err) => this.handleError(err)
    });
  }

  loadCategories() {
    this.api.getCategories('').subscribe({
      next: (res: any) => {
        this.categories = res.data;
      },
      error: (err) => this.handleError(err)
    });
  }

  updateProduct() {
    this.clearMessage();
    if (!this.product) {
      return;
    }

    const payload = {
      name: this.productForm.name,
      description: this.productForm.description,
      price: this.productForm.price,
      stock: this.productForm.stock,
      image: this.productForm.image || null,
      categoryId: this.productForm.categoryId
    };

    this.api.updateProduct(this.product.id.toString(), payload).subscribe({
      next: () => {
        this.setMessage('Product updated successfully.', 'success');
        this.router.navigate(['/products']);
      },
      error: (err) => this.handleError(err)
    });
  }

  cancel() {
    this.router.navigate(['/products']);
  }

  handleError(err: any) {
    this.showError(err);
    if (err.status === 401) {
      localStorage.removeItem('token');
      location.reload();
    }
  }
}
