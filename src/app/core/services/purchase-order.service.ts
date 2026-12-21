import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResult, PoStatus, PurchaseOrder, PurchaseOrderInput, PurchaseOrderQuery } from '../models';
import { toHttpParams, toPagedResult } from '../utils/http.util';

@Injectable({ providedIn: 'root' })
export class PurchaseOrderService {
  private readonly url = `${environment.apiUrl}/purchase-orders`;

  constructor(private http: HttpClient) {}

  getOrders(query: PurchaseOrderQuery): Observable<PagedResult<PurchaseOrder>> {
    const params = toHttpParams({
      q: query.search.trim(),
      status: query.status,
      _sort: 'id',
      _order: 'desc',
      _page: query.page,
      _limit: query.pageSize,
    });
    return this.http
      .get<PurchaseOrder[]>(this.url, { params, observe: 'response' })
      .pipe(map((response) => toPagedResult(response, query.page, query.pageSize)));
  }

  getAll(): Observable<PurchaseOrder[]> {
    return this.http.get<PurchaseOrder[]>(this.url, { params: toHttpParams({ _sort: 'id', _order: 'desc' }) });
  }

  getById(id: number): Observable<PurchaseOrder> {
    return this.http.get<PurchaseOrder>(`${this.url}/${id}`);
  }

  create(order: PurchaseOrderInput): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(this.url, order);
  }

  update(id: number, order: PurchaseOrderInput): Observable<PurchaseOrder> {
    return this.http.put<PurchaseOrder>(`${this.url}/${id}`, order);
  }

  changeStatus(id: number, status: PoStatus): Observable<PurchaseOrder> {
    return this.http.patch<PurchaseOrder>(`${this.url}/${id}`, { status });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
