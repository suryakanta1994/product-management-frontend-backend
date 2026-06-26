import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ProductListPageComponent } from './product-list-page.component';
import { AddProductPageComponent } from './add-product-page.component';
import { ProductEditPageComponent } from './product-edit-page.component';

@NgModule({
  declarations: [ProductListPageComponent, AddProductPageComponent, ProductEditPageComponent],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule.forChild([
      { path: '', component: ProductListPageComponent },
      { path: 'add', component: AddProductPageComponent },
      { path: ':id/edit', component: ProductEditPageComponent }
    ])
  ]
})
export class ProductsModule {}
