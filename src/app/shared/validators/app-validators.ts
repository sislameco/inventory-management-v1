import { AbstractControl, FormArray, FormGroup, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Custom validators. A validator is just a function: it gets the control and
 * returns null when the value is fine, or an error object such as { sku: true }.
 */
export class AppValidators {
  /** Fails when the text is only spaces ("   "). Empty is left to Validators.required. */
  static notBlank(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    return typeof value === 'string' && value.length > 0 && value.trim().length === 0 ? { whitespace: true } : null;
  }

  /** SKU format: three letters, a dash, four digits, e.g. ELE-1001 (any letter case). */
  static sku(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (value === null || value === undefined || value === '') {
      return null;
    }
    return /^[A-Za-z]{3}-\d{4}$/.test(String(value).trim()) ? null : { sku: true };
  }

  /** Fails for 2.5. Empty is left to Validators.required. */
  static integer(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (value === null || value === undefined || value === '') {
      return null;
    }
    return Number.isInteger(Number(value)) ? null : { integer: true };
  }

  /** For a FormArray: needs at least `min` rows. */
  static minItems(min: number): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null =>
      control instanceof FormArray && control.length < min ? { minItems: { required: min, actual: control.length } } : null;
  }

  /** For a FormArray of FormGroups: the given field must not repeat, e.g. the same product twice. */
  static uniqueField(field: string): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!(control instanceof FormArray)) {
        return null;
      }
      const values = control.controls
        .map((row) => (row as FormGroup).get(field)?.value)
        .filter((value) => value !== null && value !== undefined && value !== '');
      return new Set(values).size !== values.length ? { duplicate: true } : null;
    };
  }
}

/**
 * Puts the API's 400 field errors ({ sku: ['Another product already uses this SKU.'] })
 * onto the matching form controls, so they show under the right input.
 * Returns the messages that did not match any control, to show at the top of the form.
 */
export function applyServerErrors(form: FormGroup, errors: Record<string, string[]> | undefined): string[] {
  const unmatched: string[] = [];
  Object.entries(errors ?? {}).forEach(([field, messages]) => {
    const control = form.get(field);
    if (control && !(control instanceof FormArray)) {
      control.setErrors({ server: messages.join(' ') });
      control.markAsTouched();
    } else {
      unmatched.push(...messages);
    }
  });
  return unmatched;
}
