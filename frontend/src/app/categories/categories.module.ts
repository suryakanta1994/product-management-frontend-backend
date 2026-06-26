import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CategoryPageComponent } from './category-page.component';

@NgModule({
  declarations: [CategoryPageComponent],
  imports: [CommonModule, FormsModule, RouterModule.forChild([{ path: '', component: CategoryPageComponent }])]
})
export class CategoriesModule {}
