import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { BehaviorSubject, Observable, Subject, catchError, debounceTime, distinctUntilChanged, map, of, startWith, switchMap, takeUntil } from 'rxjs';
import { Category, PagedResult, Product, ProductQuery, StockStatus } from '../../core/models';
import { ConfirmService } from '../../core/services/confirm.service';
import { LookupService } from '../../core/services/lookup.service';
import { NotificationService } from '../../core/services/notification.service';
import { ProductService } from '../../core/services/product.service';
import { toApiError } from '../../core/utils/http.util';

interface ListState {
  loading: boolean;
  error: string | null;
  result: PagedResult<Product> | null;
}

type SortColumn = 'sku' | 'name' | 'categoryName' | 'price' | 'quantity';

/**
 * How the list works (reactive pattern):
 *   filters / sort / page -> query$ (BehaviorSubject) -> switchMap(API call) -> state$ -> template (async pipe)
 * switchMap cancels the previous request when the query changes, so a slow old
 * response can never overwrite a newer one.
 */
@Component({
  selector: 'app-product-list',
  templateUrl: './product-list.component.html',
})
export class ProductListComponent implements OnInit, OnDestroy {
  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly categoryControl = new FormControl<number | null>(null);
  readonly stockControl = new FormControl<StockStatus | ''>('', { nonNullable: true });

  readonly categories$: Observable<Category[]> = this.lookups.categories$;

  private readonly query$ = new BehaviorSubject<ProductQuery>({
    page: 1,
    pageSize: 10,
    sortBy: 'name',
    sortDir: 'asc',
  });

  readonly state$: Observable<ListState> = this.query$.pipe(
    switchMap((query) =>
      this.products.getProducts(query).pipe(
        map((result): ListState => ({ loading: false, error: null, result })),
        catchError((error: unknown) => of<ListState>({ loading: false, error: toApiError(error).message, result: null })),
        startWith<ListState>({ loading: true, error: null, result: null }),
      ),
    ),
  );

  /** Emits once in ngOnDestroy; takeUntil(destroy$) then ends every subscription below. */
  private readonly destroy$ = new Subject<void>();

  constructor(
    private products: ProductService,
    private lookups: LookupService,
    private notifications: NotificationService,
    private confirmService: ConfirmService,
  ) {}

  get query(): ProductQuery {
    return this.query$.value;
  }

  ngOnInit(): void {
    // Search: wait until the user stops typing for 300 ms, and skip if the text did not change.
    this.searchControl.valueChanges
      .pipe(debounceTime(300), map((text) => text.trim()), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((search) => this.updateQuery({ search, page: 1 }));

    this.categoryControl.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((categoryId) => this.updateQuery({ categoryId, page: 1 }));

    this.stockControl.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((stockStatus) => this.updateQuery({ stockStatus, page: 1 }));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  sortBy(column: SortColumn): void {
    const sameColumn = this.query.sortBy === column;
    this.updateQuery({ sortBy: column, sortDir: sameColumn && this.query.sortDir === 'asc' ? 'desc' : 'asc' });
  }

  sortIcon(column: SortColumn): string {
    if (this.query.sortBy !== column) {
      return '';
    }
    return this.query.sortDir === 'asc' ? '▲' : '▼';
  }

  goToPage(page: number): void {
    this.updateQuery({ page });
  }

  clearFilters(): void {
    // emitEvent: false stops the three valueChanges subscriptions from firing three requests.
    this.searchControl.setValue('', { emitEvent: false });
    this.categoryControl.setValue(null, { emitEvent: false });
    this.stockControl.setValue('', { emitEvent: false });
    this.updateQuery({ search: '', categoryId: null, stockStatus: '', page: 1 });
  }

  delete(product: Product): void {
    if (!this.confirmService.confirm(`Delete "${product.name}"? This cannot be undone.`)) {
      return;
    }
    this.products.delete(product.id).subscribe({
      next: () => {
        this.notifications.success(`"${product.name}" was deleted.`);
        this.updateQuery({}); // reload the current page
      },
      error: (error: unknown) => {
        const apiError = toApiError(error);
        if (!apiError.handledGlobally) {
          this.notifications.error(apiError.message); // e.g. 409: used in a purchase order
        }
      },
    });
  }

  trackById(_index: number, product: Product): number {
    return product.id;
  }

  private updateQuery(changes: Partial<ProductQuery>): void {
    this.query$.next({ ...this.query$.value, ...changes });
  }
}
