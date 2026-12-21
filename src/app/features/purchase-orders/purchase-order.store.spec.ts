import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { PagedResult, PurchaseOrder, PurchaseOrderQuery } from '../../core/models';
import { PurchaseOrderService } from '../../core/services/purchase-order.service';
import { PurchaseOrderStore } from './purchase-order.store';

describe('PurchaseOrderStore', () => {
  let store: PurchaseOrderStore;
  let api: jasmine.SpyObj<PurchaseOrderService>;
  const emptyPage = (query: PurchaseOrderQuery): PagedResult<PurchaseOrder> => ({ items: [], total: 0, page: query.page, pageSize: query.pageSize });

  beforeEach(() => {
    api = jasmine.createSpyObj<PurchaseOrderService>('PurchaseOrderService', ['getOrders']);
    TestBed.configureTestingModule({
      providers: [PurchaseOrderStore, { provide: PurchaseOrderService, useValue: api }],
    });
    store = TestBed.inject(PurchaseOrderStore);
  });

  it('loads the first page', () => {
    api.getOrders.and.callFake((query) => of(emptyPage(query)));
    store.load();

    expect(api.getOrders).toHaveBeenCalledWith({ search: '', status: '', page: 1, pageSize: 10 });
    expect(store.snapshot.loading).toBeFalse();
    expect(store.snapshot.result?.total).toBe(0);
  });

  it('keeps the query and merges changes', () => {
    api.getOrders.and.callFake((query) => of(emptyPage(query)));
    store.updateQuery({ status: 'Draft', page: 3 });
    store.updateQuery({ search: 'office' });

    expect(store.snapshot.query).toEqual({ search: 'office', status: 'Draft', page: 3, pageSize: 10 });
  });

  it('ignores an older response when a newer search starts (switchMap)', () => {
    const first = new Subject<PagedResult<PurchaseOrder>>();
    const second = new Subject<PagedResult<PurchaseOrder>>();
    api.getOrders.and.returnValues(first, second);

    store.updateQuery({ search: 'a' });
    store.updateQuery({ search: 'ab' });
    second.next({ items: [], total: 2, page: 1, pageSize: 10 });
    first.next({ items: [], total: 99, page: 1, pageSize: 10 }); // too late: already unsubscribed

    expect(store.snapshot.result?.total).toBe(2);
  });

  it('stores the error message when loading fails', () => {
    api.getOrders.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500, error: { message: 'Server down' } })));
    store.load();

    expect(store.snapshot.error).toBe('Server down');
    expect(store.snapshot.loading).toBeFalse();
  });
});
