import { StockStatusPipe } from './stock-status.pipe';

describe('StockStatusPipe', () => {
  const pipe = new StockStatusPipe(); // a pipe is a plain class: no TestBed needed

  it('labels stock levels', () => {
    expect(pipe.transform({ quantity: 0, reorderLevel: 5 })).toBe('Out of stock');
    expect(pipe.transform({ quantity: 5, reorderLevel: 5 })).toBe('Low stock'); // at the reorder level counts as low
    expect(pipe.transform({ quantity: 6, reorderLevel: 5 })).toBe('In stock');
  });

  it('returns a CSS class when asked', () => {
    expect(pipe.transform({ quantity: 2, reorderLevel: 5 }, 'class')).toBe('badge-warning');
  });

  it('handles a missing product', () => {
    expect(pipe.transform(null)).toBe('');
  });
});
