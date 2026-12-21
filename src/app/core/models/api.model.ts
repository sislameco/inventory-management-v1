export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** The error shape the mock API sends: { message, errors?: { field: [messages] } }. */
export interface ApiError {
  status: number;
  message: string;
  errors?: Record<string, string[]>;
  /** True when the error interceptor already showed a toast for it (0, 401, 403, 5xx). */
  handledGlobally: boolean;
}
