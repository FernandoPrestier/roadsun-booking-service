import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import type { AuthAccountType } from '../models/auth.model';
import { AuthService } from '../services/auth.service';

export function roleGuard(
    allowedType: AuthAccountType,
): CanActivateFn {
    return () => {
        const auth = inject(AuthService);
        const router = inject(Router);
        const user = auth.user();

        if (!auth.isAuthenticated() || !user) {
            return router.createUrlTree(['/login']);
        }

        if (user.accountType !== allowedType) {
            return router.createUrlTree([
                user.accountType === 'USER'
                    ? '/advisor'
                    : '/customer/book',
            ]);
        }

        return true;
    };
}
