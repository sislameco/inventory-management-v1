import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subject, finalize, forkJoin, of, takeUntil } from 'rxjs';
import { Product, PurchaseOrder, PurchaseOrderInput, Supplier } from '../../core/models';
import { LookupService } from '../../core/services/lookup.service';
import { NotificationService } from '../../core/services/notification.service';
import { ProductService } from '../../core/services/product.service';
import { PurchaseOrderService } from '../../core/services/purchase-order.service';
import { toApiError } from '../../core/utils/http.util';
import { AppValidators, applyServerErrors } from '../../shared/validators/app-validators';

/** One row of the order: which product, how many, at what price. */
type LineForm = FormGroup<{
  productId: FormControl<number | null>;
  quantity: FormControl<number>;
  unitPrice: FormControl<number>;
}>;

/**
 * Create and edit a purchase order. The product rows are a FormArray:
 * a list of FormGroups that can grow and shrink while the user works.
 */
@Component({
  selector: 'app-purchase-order-form',
  templateUrl: './purchase-order-form.component.html',
})
export class PurchaseOrderFormComponent implements OnInit, OnDestroy {
  readonly form = this.fb.group({
    supplierId: this.fb.control<number | null>(null, Validators.required),
    notes: this.fb.nonNullable.control('', Validators.maxLength(500)),
    lines: this.fb.array<LineForm>([], [AppValidators.minItems(1), AppValidators.uniqueField('productId')]),
  });

  readonly suppliers$: Observable<Supplier[]> = this.lookups.suppliers$;
  products: Product[] = [];

  orderId: number | null = null;
  poNumber = '';
  loading = true;
  saving = false;
  loadError = '';
  formErrors: string[] = [];

  private readonly destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private orders: PurchaseOrderService,
    private productService: ProductService,
    private lookups: LookupService,
    private notifications: NotificationService,
  ) {}

  get lines(): FormArray<LineForm> {
    return this.form.controls.lines;
  }

  get isEdit(): boolean {
    return this.orderId !== null;
  }

  /** Recalculated on every change detection. Cheap here (a few rows); for big lists use valueChanges + a field. */
  get grandTotal(): number {
    return this.lines.controls.reduce((sum, line) => sum + this.lineTotal(line), 0);
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.orderId = id ? Number(id) : null;

    // forkJoin: run both requests at the same time and continue when BOTH have finished.
    forkJoin({
      products: this.productService.getAll(),
      order: this.orderId ? this.orders.getById(this.orderId) : of(null),
    })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: ({ products, order }) => {
          this.products = products;
          if (order) {
            this.fillForm(order);
          } else {
            this.startNewOrder();
          }
        },
        error: (error: unknown) => (this.loadError = toApiError(error).message),
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  addLine(productId: number | null = null): void {
    this.lines.push(this.createLine(productId));
  }

  removeLine(index: number): void {
    this.lines.removeAt(index);
    this.lines.markAsDirty();
  }

  lineTotal(line: LineForm): number {
    const { quantity, unitPrice } = line.getRawValue();
    return (Number(quantity) || 0) * (Number(unitPrice) || 0);
  }

  /** Products shown in a row's drop-down: active ones, plus the one already chosen in that row. */
  productOptions(line: LineForm): Product[] {
    const selectedId = line.controls.productId.value;
    return this.products.filter((product) => product.isActive || product.id === selectedId);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.lines.markAsDirty();
      return;
    }

    const value = this.form.getRawValue();
    const input: PurchaseOrderInput = {
      supplierId: Number(value.supplierId),
      notes: value.notes.trim(),
      lines: value.lines.map((line) => ({
        productId: Number(line.productId),
        quantity: Number(line.quantity),
        unitPrice: Number(line.unitPrice),
      })),
    };
    const request$ = this.orderId ? this.orders.update(this.orderId, input) : this.orders.create(input);

    this.saving = true;
    this.formErrors = [];
    request$.pipe(finalize(() => (this.saving = false))).subscribe({
      next: (order: PurchaseOrder) => {
        this.notifications.success(`${order.poNumber} was saved as ${order.status}.`);
        this.router.navigate(['/purchase-orders', order.id]);
      },
      error: (error: unknown) => {
        const apiError = toApiError(error);
        if (apiError.status === 400 && apiError.errors) {
          this.formErrors = applyServerErrors(this.form, apiError.errors);
        } else if (!apiError.handledGlobally) {
          this.formErrors = [apiError.message]; // e.g. 409: the order is no longer a draft
        }
      },
    });
  }

  private startNewOrder(): void {
    // The dashboard's "Reorder" button opens /purchase-orders/new?productId=5
    const productId = Number(this.route.snapshot.queryParamMap.get('productId'));
    this.addLine(this.products.some((p) => p.id === productId) ? productId : null);
  }

  private fillForm(order: PurchaseOrder): void {
    if (order.status !== 'Draft') {
      this.notifications.info(`${order.poNumber} is ${order.status} and can no longer be edited.`);
      this.router.navigate(['/purchase-orders', order.id]);
      return;
    }
    this.poNumber = order.poNumber;
    this.form.patchValue({ supplierId: order.supplierId, notes: order.notes });
    this.lines.clear();
    order.lines.forEach((line) => this.lines.push(this.createLine(line.productId, line.quantity, line.unitPrice)));
  }

  private createLine(productId: number | null, quantity = 1, unitPrice?: number): LineForm {
    const product = this.products.find((p) => p.id === productId);
    const line: LineForm = this.fb.group({
      productId: this.fb.control<number | null>(productId, Validators.required),
      quantity: this.fb.nonNullable.control(quantity, [Validators.required, Validators.min(1), AppValidators.integer]),
      unitPrice: this.fb.nonNullable.control(unitPrice ?? product?.price ?? 0, [Validators.required, Validators.min(0)]),
    });

    // When the user picks a product, copy its price into the row (they can still change it).
    line.controls.productId.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((id) => {
      const picked = this.products.find((p) => p.id === id);
      if (picked) {
        line.controls.unitPrice.setValue(picked.price);
      }
    });
    return line;
  }
}
