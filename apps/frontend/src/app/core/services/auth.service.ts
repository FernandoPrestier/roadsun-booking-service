import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import type {
    AuthenticatedUser,
    LoginRequest,
    LoginResponse,
} from '../models/auth.model';
import { environment } from '../config/api.config';

const TOKEN_KEY = 'roadsun_access_token';
const USER_KEY = 'roadsun_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
    private readonly http = inject(HttpClient);
    private readonly router = inject(Router);

    private readonly _token = signal<string | null>(
        this.readStoredToken(),
    );
    private readonly _user = signal<AuthenticatedUser | null>(
        this.readStoredUser(),
    );

    readonly token = this._token.asReadonly();
    readonly user = this._user.asReadonly();
    readonly isAuthenticated = computed(() =>
        Boolean(this._token() && this._user()),
    );
    readonly isAdvisor = computed(
        () => this._user()?.accountType === 'USER',
    );
    readonly isCustomer = computed(
        () => this._user()?.accountType === 'CUSTOMER',
    );

    login(payload: LoginRequest) {
        return this.http
            .post<LoginResponse>(
                `${environment.apiUrl}/auth/login`,
                payload,
            )
            .pipe(
                tap((res) => {
                    localStorage.setItem(TOKEN_KEY, res.accessToken);
                    localStorage.setItem(
                        USER_KEY,
                        JSON.stringify(res.user),
                    );
                    this._token.set(res.accessToken);
                    this._user.set(res.user);
                }),
            );
    }

    logout(): void {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        this._token.set(null);
        this._user.set(null);
        void this.router.navigate(['/login']);
    }

    private readStoredToken(): string | null {
        return typeof localStorage !== 'undefined'
            ? localStorage.getItem(TOKEN_KEY)
            : null;
    }

    private readStoredUser(): AuthenticatedUser | null {
        if (typeof localStorage === 'undefined') return null;
        const raw = localStorage.getItem(USER_KEY);
        if (!raw) return null;
        try {
            return JSON.parse(raw) as AuthenticatedUser;
        } catch {
            return null;
        }
    }
}
