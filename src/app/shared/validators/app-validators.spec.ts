import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { AppValidators, applyServerErrors } from './app-validators';

describe('AppValidators', () => {
  it('notBlank rejects text made only of spaces', () => {
    expect(AppValidators.notBlank(new FormControl('   '))).toEqual({ whitespace: true });
    expect(AppValidators.notBlank(new FormControl('Desk'))).toBeNull();
    expect(AppValidators.notBlank(new FormControl(''))).toBeNull(); // empty is Validators.required's job
  });

  it('sku accepts ABC-1234 in any letter case', () => {
    expect(AppValidators.sku(new FormControl('ELE-1001'))).toBeNull();
    expect(AppValidators.sku(new FormControl('ele-1001'))).toBeNull();
    expect(AppValidators.sku(new FormControl('EL-1'))).toEqual({ sku: true });
  });

  it('integer rejects decimals', () => {
    expect(AppValidators.integer(new FormControl(3))).toBeNull();
    expect(AppValidators.integer(new FormControl(2.5))).toEqual({ integer: true });
  });

  it('minItems needs enough rows in a FormArray', () => {
    const lines = new FormArray<FormControl<number>>([], AppValidators.minItems(1));
    expect(lines.errors).toEqual({ minItems: { required: 1, actual: 0 } });
    lines.push(new FormControl(1, { nonNullable: true }));
    expect(lines.errors).toBeNull();
  });

  it('uniqueField finds the same product twice', () => {
    const row = (productId: number) => new FormGroup({ productId: new FormControl(productId) });
    const lines = new FormArray([row(1), row(2)], AppValidators.uniqueField('productId'));
    expect(lines.errors).toBeNull();
    lines.push(row(1));
    expect(lines.errors).toEqual({ duplicate: true });
  });
});

describe('applyServerErrors', () => {
  it('puts API field errors on the matching controls and returns the rest', () => {
    const form = new FormGroup({ sku: new FormControl('ELE-1001') });
    const unmatched = applyServerErrors(form, { sku: ['SKU already used.'], other: ['Something else.'] });

    expect(form.controls.sku.errors).toEqual({ server: 'SKU already used.' });
    expect(form.controls.sku.touched).toBeTrue();
    expect(unmatched).toEqual(['Something else.']);
  });
});
