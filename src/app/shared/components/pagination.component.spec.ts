import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { PaginationComponent } from './pagination.component';

describe('PaginationComponent', () => {
  let fixture: ComponentFixture<PaginationComponent>;
  let component: PaginationComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ declarations: [PaginationComponent] }).compileComponents();
    fixture = TestBed.createComponent(PaginationComponent);
    component = fixture.componentInstance;
  });

  function setInputs(page: number, pageSize: number, total: number): void {
    component.page = page;
    component.pageSize = pageSize;
    component.total = total;
    fixture.detectChanges();
  }

  it('shows the range of rows', () => {
    setInputs(2, 10, 23);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Showing 11–20 of 23');
    expect(text).toContain('Page 2 of 3');
  });

  it('emits the next page when Next is clicked', () => {
    setInputs(1, 10, 23);
    const emitted: number[] = [];
    component.pageChange.subscribe((page) => emitted.push(page));

    const buttons = fixture.debugElement.queryAll(By.css('button'));
    buttons[1].nativeElement.click();

    expect(emitted).toEqual([2]);
  });

  it('disables Previous on the first page', () => {
    setInputs(1, 10, 23);
    const previous = fixture.debugElement.queryAll(By.css('button'))[0].nativeElement as HTMLButtonElement;
    expect(previous.disabled).toBeTrue();
  });

  it('hides itself when there are no rows', () => {
    setInputs(1, 10, 0);
    expect(fixture.debugElement.query(By.css('.pagination'))).toBeNull();
  });
});
