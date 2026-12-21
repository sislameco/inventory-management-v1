import { Directive, Input, OnDestroy, OnInit, TemplateRef, ViewContainerRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { Permission } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';

/**
 * Structural directive for permission-based UI:
 *   <button *appHasPermission="'product.manage'">New product</button>
 * Like *ngIf, it adds or removes the element from the DOM (it is not just hidden).
 */
@Directive({ selector: '[appHasPermission]' })
export class HasPermissionDirective implements OnInit, OnDestroy {
  @Input('appHasPermission') permission!: Permission;

  private hasView = false;
  private subscription?: Subscription;

  constructor(
    private templateRef: TemplateRef<unknown>,
    private viewContainer: ViewContainerRef,
    private auth: AuthService,
  ) {}

  ngOnInit(): void {
    // Re-check whenever the signed-in user changes.
    this.subscription = this.auth.currentUser$.subscribe(() => this.render());
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  private render(): void {
    const allowed = this.auth.hasPermission(this.permission);
    if (allowed && !this.hasView) {
      this.viewContainer.createEmbeddedView(this.templateRef);
      this.hasView = true;
    } else if (!allowed && this.hasView) {
      this.viewContainer.clear();
      this.hasView = false;
    }
  }
}
