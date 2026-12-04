import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { roleGuard } from './core/guards/role.guard';
import { AuthService } from './core/services/auth.service';

const homeRedirectGuard: CanActivateFn = () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const user = auth.user();

    if (!auth.isAuthenticated() || !user) {
        return router.createUrlTree(['/login']);
    }

    return router.createUrlTree([
        user.accountType === 'USER' ? '/advisor' : '/customer/book',
    ]);
};

export const routes: Routes = [
    {
        path: '',
        pathMatch: 'full',
        canActivate: [homeRedirectGuard],
        children: [],
    },
    {
        path: 'login',
        loadComponent: () =>
            import(
                './features/auth/pages/login-page/login-page.component'
            ).then((m) => m.LoginPageComponent),
    },
    {
        path: 'customer/book',
        canActivate: [roleGuard('CUSTOMER')],
        loadComponent: () =>
            import(
                './features/customer/pages/customer-booking-page/customer-booking-page.component'
            ).then((m) => m.CustomerBookingPageComponent),
    },
    {
        path: 'customer/appointments',
        canActivate: [roleGuard('CUSTOMER')],
        loadComponent: () =>
            import(
                './features/customer/pages/customer-appointments-page/customer-appointments-page.component'
            ).then((m) => m.CustomerAppointmentsPageComponent),
    },
    {
        path: 'advisor',
        canActivate: [roleGuard('USER')],
        loadComponent: () =>
            import(
                './features/advisor/pages/advisor-board-page/advisor-board-page.component'
            ).then((m) => m.AdvisorBoardPageComponent),
    },
    {
        path: '**',
        redirectTo: 'login',
    },
];
