import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Subject, Subscription, catchError, map, of, switchMap, tap } from 'rxjs';
import { PagedResult, PurchaseOrder, PurchaseOrderQuery } from '../../core/models';
import { PurchaseOrderService } from '../../core/services/purchase-order.service';
import { toApiError } from '../../core/utils/http.util';

export interface PurchaseOrderListState {
  query: PurchaseOrderQuery;
  result: PagedResult<PurchaseOrder> | null;
  loading: boolean;
  error: string | null;
}

const initialState: PurchaseOrderListState = {
  query: { search: '', status: '', page: 1, pageSize: 10 },
  result: null,
  loading: false,
  error: null,
};

/**
 * A small store (state management without NgRx) for the purchase order list.
 * - The whole state lives in one BehaviorSubject; components read it through state$.
 * - Only the store's methods change it (components cannot call next()).
 * - It is provided in PurchaseOrdersModule, so the filters and page are kept while the
 *   user opens an order and comes back to the list.
 * NgRx would add actions, reducers and effects; for one list this is simpler and enough.
 */
@Injectable()
export class PurchaseOrderStore implements OnDestroy {
  private readonly state = new BehaviorSubject<PurchaseOrderListState>(initialState);
  readonly state$: Observable<PurchaseOrderListState> = this.state.asObservable();

  private readonly load$ = new Subject<PurchaseOrderQuery>();
  private readonly subscription: Subscription;

  constructor(private api: PurchaseOrderService) {
    this.subscription = this.load$
      .pipe(
        tap(() => this.setState({ loading: true, error: null })),
        // switchMap: a newer search cancels the request that is still running.
        switchMap((query) =>
          this.api.getOrders(query).pipe(
            map((result) => ({ result, error: null as string | null })),
            catchError((error: unknown) => of({ result: null, error: toApiError(error).message })),
          ),
        ),
      )
      .subscribe(({ result, error }) => this.setState({ result, error, loading: false }));
  }

  get snapshot(): PurchaseOrderListState {
    return this.state.value;
  }

  load(): void {
    this.load$.next(this.snapshot.query);
  }

  updateQuery(changes: Partial<PurchaseOrderQuery>): void {
    this.setState({ query: { ...this.snapshot.query, ...changes } });
    this.load();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  private setState(changes: Partial<PurchaseOrderListState>): void {
    // Always a new object (never mutate the old one), so OnPush views and distinctUntilChanged notice the change.
    this.state.next({ ...this.state.value, ...changes });
  }
}
