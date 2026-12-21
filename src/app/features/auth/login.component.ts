import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { toApiError } from '../../core/utils/http.util';
import { AuthService } from '../../core/services/auth.service';

interface DemoAccount {
  username: string;
  password: string;
  role: string;
}

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit {
  // fb.nonNullable: form.reset() goes back to '' instead of null, and the types say string.
  readonly form = this.fb.nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  submitting = false;
  errorMessage = '';

  /** Mock accounts from mock-api/db.seed.json, shown so a reviewer can try each role. */
  readonly demoAccounts: DemoAccount[] = [
    { username: 'admin', password: 'admin123', role: 'Administrator' },
    { username: 'manager', password: 'manager123', role: 'Inventory Manager' },
    { username: 'buyer', password: 'buyer123', role: 'Purchasing Officer' },
  ];

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.router.navigateByUrl('/dashboard');
    }
  }

  useAccount(account: DemoAccount): void {
    this.form.setValue({ username: account.username, password: account.password });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { username, password } = this.form.getRawValue();
    this.submitting = true;
    this.errorMessage = '';

    this.auth
      .login(username, password)
      .pipe(finalize(() => (this.submitting = false)))
      .subscribe({
        next: () => {
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          this.router.navigateByUrl(returnUrl && returnUrl.startsWith('/') ? returnUrl : '/dashboard');
        },
        error: (error: unknown) => {
          this.errorMessage = toApiError(error).message;
        },
      });
  }
}
