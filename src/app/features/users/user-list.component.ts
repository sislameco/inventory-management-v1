import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { User } from '../../core/models';
import { LookupService } from '../../core/services/lookup.service';

/** Administrators only (see the route's permission): who can sign in, and with which role. */
@Component({
  selector: 'app-user-list',
  template: `
    <div class="page-header">
      <div>
        <h1>Users</h1>
        <p class="muted">Accounts and their roles. The mock API never sends passwords.</p>
      </div>
    </div>

    <div class="card table-card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Username</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let user of users$ | async">
              <td>{{ user.fullName }}</td>
              <td class="mono">{{ user.username }}</td>
              <td><span class="badge badge-info">{{ user.role | roleLabel }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class UserListComponent {
  readonly users$: Observable<User[]> = this.lookups.getUsers();

  constructor(private lookups: LookupService) {}
}
