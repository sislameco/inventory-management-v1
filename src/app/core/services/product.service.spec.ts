import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PagedResult, Product } from '../models';
import { ProductService } from './product.service';

describe('ProductService', () => {
  let service: ProductService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(ProductService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends json-server query parameters and reads X-Total-Count', () => {
    const results: PagedResult<Product>[] = [];
    service
      .getProducts({ search: ' desk ', categoryId: 3, stockStatus: '', sortBy: 'price', sortDir: 'desc', page: 2, pageSize: 5 })
      .subscribe((r) => results.push(r));

    const request = http.expectOne((r) => r.url === '/api/products');
    const params = request.request.params;
    expect(params.get('q')).toBe('desk');
    expect(params.get('categoryId')).toBe('3');
    expect(params.has('stockStatus')).toBeFalse(); // empty values are not sent
    expect(params.get('_sort')).toBe('price');
    expect(params.get('_order')).toBe('desc');
    expect(params.get('_page')).toBe('2');
    expect(params.get('_limit')).toBe('5');

    request.flush([{ id: 13, name: 'Standing Desk' }], { headers: { 'X-Total-Count': '11' } });

    expect(results.length).toBe(1);
    expect(results[0].total).toBe(11);
    expect(results[0].page).toBe(2);
    expect(results[0].items.length).toBe(1);
  });

  it('updates with PUT', () => {
    const input = { sku: 'ELE-1001', name: 'Laptop', categoryId: 1, price: 900, quantity: 3, reorderLevel: 2, isActive: true };
    service.update(1, input).subscribe();

    const request = http.expectOne('/api/products/1');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(input);
    request.flush({ id: 1, ...input });
  });
});
