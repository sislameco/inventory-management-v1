import { HttpErrorResponse, HttpParams, HttpResponse } from '@angular/common/http';
import { ApiError, PagedResult } from '../models';

/** Turns { q: 'lap', page: 1, empty: '' } into ?q=lap&page=1, skipping empty values. */
export function toHttpParams(values: Record<string, string | number | boolean | null | undefined>): HttpParams {
  let params = new HttpParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') {
      params = params.set(key, String(value));
    }
  });
  return params;
}

/**
 * json-server returns one page as a plain array and puts the full row count
 * in the X-Total-Count header. This joins the two into a PagedResult.
 */
export function toPagedResult<T>(response: HttpResponse<T[]>, page: number, pageSize: number): PagedResult<T> {
  const items = response.body ?? [];
  const total = Number(response.headers.get('X-Total-Count') ?? items.length);
  return { items, total, page, pageSize };
}

/** Converts any error from HttpClient into one predictable shape for components. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof HttpErrorResponse) {
    const body = error.error as Partial<ApiError> | null;
    const status = error.status;
    const message =
      body?.message ??
      (status === 0 ? 'Cannot reach the server. Is the mock API running (npm run api)?' : `Request failed (${status}).`);
    return {
      status,
      message,
      errors: body?.errors,
      handledGlobally: status === 0 || status === 401 || status === 403 || status >= 500,
    };
  }
  return { status: -1, message: 'Something went wrong.', handledGlobally: false };
}
