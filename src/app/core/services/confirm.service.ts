import { Injectable } from '@angular/core';

/**
 * Asks the user to confirm a risky action (delete, cancel order).
 * It uses the browser's built-in dialog to keep things simple. Because components
 * call this service instead of window.confirm directly, a unit test can replace it
 * with a fake, and it can later be swapped for a nicer modal without touching them.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  confirm(message: string): boolean {
    return window.confirm(message);
  }
}
