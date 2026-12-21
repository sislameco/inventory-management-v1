import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResult, Product, ProductInput, ProductQuery } from '../models';
import { toHttpParams, toPagedResult } from '../utils/http.util';

/** All product HTTP calls. Components never use HttpClient directly. */
@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly url = `${environment.apiUrl}/products`;

  constructor(private http: HttpClient) {}

  /** One page of products. Query names (_page, _sort, q ...) are json-server's. */
  getProducts(query: ProductQuery): Observable<PagedResult<Product>> {
    const params = toHttpParams({
      q: query.search?.trim(),
      categoryId: query.categoryId,
      stockStatus: query.stockStatus,
      _sort: query.sortBy,
      _order: query.sortDir,
      _page: query.page,
      _limit: query.pageSize,
    });
    return this.http
      .get<Product[]>(this.url, { params, observe: 'response' })
      .pipe(map((response) => toPagedResult(response, query.page, query.pageSize)));
  }

  /** Every product, for drop-downs and the dashboard. */
  getAll(): Observable<Product[]> {
    return this.http.get<Product[]>(this.url, { params: toHttpParams({ _sort: 'name', _order: 'asc' }) });
  }

  getById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.url}/${id}`);
  }

  create(product: ProductInput): Observable<Product> {
    return this.http.post<Product>(this.url, product);
  }

  update(id: number, product: ProductInput): Observable<Product> {
    return this.http.put<Product>(`${this.url}/${id}`, product);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
