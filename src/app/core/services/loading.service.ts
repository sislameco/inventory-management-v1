import { Injectable } from '@angular/core';
import { BehaviorSubject, debounceTime, distinctUntilChanged, map } from 'rxjs';

/** Counts HTTP requests in flight. The loading bar shows while the count is above 0. */
@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly pending = new BehaviorSubject<number>(0);

  readonly loading$ = this.pending.pipe(
    map((count) => count > 0),
    distinctUntilChanged(),
    // Emit on the next tick. Requests often start while Angular is rendering a page;
    // changing the bar in the same tick would cause ExpressionChangedAfterItHasBeenCheckedError.
    debounceTime(0),
  );

  start(): void {
    this.pending.next(this.pending.value + 1);
  }

  stop(): void {
    this.pending.next(Math.max(0, this.pending.value - 1));
  }
}
