import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { Category, Product, ProductInput } from '../../core/models';
import { LookupService } from '../../core/services/lookup.service';
import { NotificationService } from '../../core/services/notification.service';
import { ProductService } from '../../core/services/product.service';
import { toApiError } from '../../core/utils/http.util';
import { AppValidators, applyServerErrors } from '../../shared/validators/app-validators';

/** One form for both routes: /products/new (create) and /products/:id/edit (edit). */
@Component({
  selector: 'app-product-form',
  templateUrl: './product-form.component.html',
})
export class ProductFormComponent implements OnInit {
  readonly form = this.fb.group({
    sku: this.fb.nonNullable.control('', [Validators.required, AppValidators.sku]),
    name: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100), AppValidators.notBlank]),
    categoryId: this.fb.control<number | null>(null, Validators.required),
    price: this.fb.nonNullable.control(0, [Validators.required, Validators.min(0)]),
    quantity: this.fb.nonNullable.control(0, [Validators.required, Validators.min(0), AppValidators.integer]),
    reorderLevel: this.fb.nonNullable.control(5, [Validators.required, Validators.min(0), AppValidators.integer]),
    isActive: this.fb.nonNullable.control(true),
  });

  readonly categories$: Observable<Category[]> = this.lookups.categories$;

  productId: number | null = null;
  loading = false;
  saving = false;
  loadError = '';
  formErrors: string[] = [];

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private products: ProductService,
    private lookups: LookupService,
    private notifications: NotificationService,
  ) {}

  get isEdit(): boolean {
    return this.productId !== null;
  }

  ngOnInit(): void {
    // A snapshot is enough here: going from one product's edit page straight to another's is not possible in this UI.
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.productId = Number(id);
      this.load(this.productId);
    }
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // shows every field's error message
      return;
    }

    const value = this.form.getRawValue();
    const input: ProductInput = {
      sku: value.sku.trim().toUpperCase(),
      name: value.name.trim(),
      categoryId: Number(value.categoryId),
      price: Number(value.price),
      quantity: Number(value.quantity),
      reorderLevel: Number(value.reorderLevel),
      isActive: value.isActive,
    };
    const request$ = this.productId ? this.products.update(this.productId, input) : this.products.create(input);

    this.saving = true;
    this.formErrors = [];
    request$.pipe(finalize(() => (this.saving = false))).subscribe({
      next: (product: Product) => {
        this.notifications.success(`"${product.name}" was saved.`);
        this.router.navigate(['/products']);
      },
      error: (error: unknown) => {
        const apiError = toApiError(error);
        if (apiError.status === 400) {
          // Server-side validation, e.g. "Another product already uses this SKU."
          this.formErrors = applyServerErrors(this.form, apiError.errors);
          if (!apiError.errors) {
            this.formErrors = [apiError.message];
          }
        } else if (!apiError.handledGlobally) {
          this.formErrors = [apiError.message];
        }
      },
    });
  }

  private load(id: number): void {
    this.loading = true;
    this.products
      .getById(id)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (product) => this.form.patchValue(product),
        error: (error: unknown) => (this.loadError = toApiError(error).message),
      });
  }
}
