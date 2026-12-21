import { Component } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ROLE_PERMISSIONS, User } from '../models';
import { AuthService } from '../services/auth.service';
import { NAV_ITEMS, NavItem } from './nav-items';

/**
 * The page frame for signed-in users: top bar, side menu, and a <router-outlet>
 * where the child routes (dashboard, products ...) are shown.
 * The login page is outside the shell, so it has no menu.
 */
@Component({
  selector: 'app-shell',
  templateUrl: './shell.component.html',
  styleUrls: ['./shell.component.scss'],
})
export class ShellComponent {
  readonly user$: Observable<User | null> = this.auth.currentUser$;

  /** Role-based navigation: each role sees only the menu items it may open. */
  readonly navItems$: Observable<NavItem[]> = this.user$.pipe(
    map((user) => (user ? NAV_ITEMS.filter((item) => ROLE_PERMISSIONS[user.role].includes(item.permission)) : [])),
  );

  menuOpen = false;

  constructor(private auth: AuthService) {}

  logout(): void {
    this.auth.logout();
  }
}
