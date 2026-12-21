import { Component, Input } from '@angular/core';
import { AbstractControl } from '@angular/forms';

/**
 * Shows the first validation message for a form control, but only after the user
 * has touched or changed it (so an empty form does not start out full of red text).
 *   <app-field-error [control]="form.controls.name" label="Name"></app-field-error>
 * Not OnPush on purpose: the control's state changes without any @Input changing.
 */
@Component({
  selector: 'app-field-error',
  template: `<div class="field-error" *ngIf="message">{{ message }}</div>`,
})
export class FieldErrorComponent {
  @Input() control: AbstractControl | null = null;
  @Input() label = 'This field';

  get message(): string | null {
    const control = this.control;
    if (!control || !control.errors || !(control.touched || control.dirty)) {
      return null;
    }
    const errors = control.errors;
    if (errors['required']) return `${this.label} is required.`;
    if (errors['whitespace']) return `${this.label} cannot be only spaces.`;
    if (errors['maxlength']) return `${this.label} must be ${errors['maxlength'].requiredLength} characters or fewer.`;
    if (errors['min']) return `${this.label} must be ${errors['min'].min} or more.`;
    if (errors['integer']) return `${this.label} must be a whole number.`;
    if (errors['sku']) return 'SKU must look like ABC-1234.';
    if (errors['minItems']) return `Add at least ${errors['minItems'].required} item.`;
    if (errors['duplicate']) return 'The same product is on the order more than once.';
    if (errors['server']) return errors['server'];
    return `${this.label} is not valid.`;
  }
}
