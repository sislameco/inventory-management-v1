import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Category, Supplier, User } from '../models';

/**
 * Lists that rarely change. shareReplay(1) calls the API once, then every later
 * subscriber gets the cached value. If the call fails, the next subscriber retries.
 */
@Injectable({ providedIn: 'root' })
export class LookupService {
  readonly categories$: Observable<Category[]> = this.http
    .get<Category[]>(`${environment.apiUrl}/categories`, { params: { _sort: 'name' } })
    .pipe(shareReplay(1));

  readonly suppliers$: Observable<Supplier[]> = this.http
    .get<Supplier[]>(`${environment.apiUrl}/suppliers`, { params: { _sort: 'name' } })
    .pipe(shareReplay(1));

  constructor(private http: HttpClient) {}

  /** Not cached: the list of users is only for administrators. */
  getUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${environment.apiUrl}/users`);
  }
}
