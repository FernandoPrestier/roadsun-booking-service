import { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    OnInit,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import type { AuthAccountType } from '../../../../core/models/auth.model';
import { AuthService } from '../../../../core/services/auth.service';
import { AppButtonComponent } from '../../../../shared/ui/atoms/app-button/app-button.component';
import { AppIconComponent } from '../../../../shared/ui/atoms/app-icon/app-icon.component';
import { AlertBannerComponent } from '../../../../shared/ui/molecules/alert-banner/alert-banner.component';
import { FormFieldComponent } from '../../../../shared/ui/molecules/form-field/form-field.component';
import { AuthLayoutTemplateComponent } from '../../../../shared/ui/templates/auth-layout-template/auth-layout-template.component';

interface DemoAccountOption {
    label: string;
    email: string;
    accountType: AuthAccountType;
}

const DEMO_PASSWORD = 'RoadsunDemo2026!';

const DEMO_ACCOUNTS: DemoAccountOption[] = [
    {
        label: 'Cliente Centro',
        email: 'cliente.centro@roadsun.demo',
        accountType: 'CUSTOMER',
    },
    {
        label: 'Cliente Río',
        email: 'cliente.rio@roadsun.demo',
        accountType: 'CUSTOMER',
    },
    {
        label: 'Cliente Otay',
        email: 'cliente.otay@roadsun.demo',
        accountType: 'CUSTOMER',
    },
    {
        label: 'Asesor Centro',
        email: 'centro@roadsun.demo',
        accountType: 'USER',
    },
    {
        label: 'Asesor Río',
        email: 'rio@roadsun.demo',
        accountType: 'USER',
    },
    {
        label: 'Asesor Otay',
        email: 'otay@roadsun.demo',
        accountType: 'USER',
    },
];

@Component({
    selector: 'app-login-page',
    standalone: true,
    imports: [
        FormsModule,
        AppButtonComponent,
        AppIconComponent,
        AlertBannerComponent,
        FormFieldComponent,
        AuthLayoutTemplateComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-auth-layout-template
            subtitle="Inicia sesión para gestionar o agendar tu cita de servicio"
        >
            <form class="space-y-5" (ngSubmit)="submit()">
                <!-- Account type switch -->
                <div class="space-y-1.5">
                    <span class="block text-sm font-medium text-slate-700">
                        Tipo de cuenta
                    </span>
                    <div
                        class="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1"
                        role="tablist"
                        aria-label="Tipo de cuenta"
                    >
                        <button
                            type="button"
                            role="tab"
                            [attr.aria-selected]="accountType() === 'CUSTOMER'"
                            (click)="selectRole('CUSTOMER')"
                            class="flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition"
                            [class]="
                                accountType() === 'CUSTOMER'
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                            "
                        >
                            <app-icon name="user" size="sm" />
                            <span>Cliente</span>
                        </button>
                        <button
                            type="button"
                            role="tab"
                            [attr.aria-selected]="accountType() === 'USER'"
                            (click)="selectRole('USER')"
                            class="flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition"
                            [class]="
                                accountType() === 'USER'
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                            "
                        >
                            <app-icon name="shield" size="sm" />
                            <span>Asesor</span>
                        </button>
                    </div>
                </div>

                @if (errorMessage(); as err) {
                    <app-alert-banner
                        variant="error"
                        [message]="err"
                        [dismissible]="true"
                        (dismissed)="errorMessage.set(null)"
                    />
                }

                <app-form-field
                    label="Correo electrónico"
                    forId="login-email"
                    [required]="true"
                >
                    <input
                        id="login-email"
                        name="email"
                        type="email"
                        autocomplete="email"
                        required
                        [ngModel]="email()"
                        (ngModelChange)="email.set($event)"
                        placeholder="usuario@roadsun.demo"
                        class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                </app-form-field>

                <app-form-field
                    label="Contraseña"
                    forId="login-password"
                    [required]="true"
                >
                    <input
                        id="login-password"
                        name="password"
                        type="password"
                        autocomplete="current-password"
                        required
                        [ngModel]="password()"
                        (ngModelChange)="password.set($event)"
                        placeholder="••••••••••••"
                        class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                </app-form-field>

                <app-button
                    type="submit"
                    variant="primary"
                    size="lg"
                    [fullWidth]="true"
                    [loading]="submitting()"
                >
                    Ingresar a ROADSUN
                </app-button>
            </form>

            <!-- 1-click Demo Credentials -->
            <div class="mt-6 border-t border-slate-200 pt-5">
                <p
                    class="text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                    Acceso rápido demo ({{
                        accountType() === 'CUSTOMER' ? 'Clientes' : 'Asesores'
                    }})
                </p>
                <p class="mt-1 text-xs text-slate-500">
                    Autocompleta correo y contraseña demo en 1 clic:
                </p>
                <div class="mt-3 flex flex-wrap gap-2">
                    @for (demo of filteredDemoAccounts(); track demo.email) {
                        <app-button
                            variant="secondary"
                            size="sm"
                            (clicked)="fillDemo(demo)"
                        >
                            {{ demo.label }}
                        </app-button>
                    }
                </div>
            </div>
        </app-auth-layout-template>
    `,
})
export class LoginPageComponent implements OnInit {
    private readonly auth = inject(AuthService);
    private readonly router = inject(Router);

    protected readonly accountType = signal<AuthAccountType>('CUSTOMER');
    protected readonly email = signal<string>('');
    protected readonly password = signal<string>('');
    protected readonly submitting = signal<boolean>(false);
    protected readonly errorMessage = signal<string | null>(null);

    protected readonly filteredDemoAccounts = computed(() =>
        DEMO_ACCOUNTS.filter(
            (acc) => acc.accountType === this.accountType(),
        ),
    );

    ngOnInit(): void {
        if (this.auth.isAuthenticated()) {
            this.redirectByRole();
        }
    }

    protected selectRole(role: AuthAccountType): void {
        this.accountType.set(role);
        this.errorMessage.set(null);
    }

    protected fillDemo(demo: DemoAccountOption): void {
        this.accountType.set(demo.accountType);
        this.email.set(demo.email);
        this.password.set(DEMO_PASSWORD);
        this.errorMessage.set(null);
    }

    protected submit(): void {
        const email = this.email().trim();
        const password = this.password();
        if (!email || !password) {
            this.errorMessage.set(
                'Ingresa tu correo electrónico y contraseña.',
            );
            return;
        }

        this.submitting.set(true);
        this.errorMessage.set(null);

        this.auth
            .login({
                email,
                password,
                accountType: this.accountType(),
            })
            .subscribe({
                next: () => {
                    this.submitting.set(false);
                    this.redirectByRole();
                },
                error: (err: unknown) => {
                    this.submitting.set(false);
                    if (err instanceof HttpErrorResponse) {
                        const msg = (
                            err.error as { message?: string | string[] }
                        )?.message;
                        this.errorMessage.set(
                            Array.isArray(msg)
                                ? msg.join(', ')
                                : (msg ?? 'Credenciales inválidas.'),
                        );
                    } else {
                        this.errorMessage.set(
                            'No se pudo iniciar sesión. Verifica tu conexión.',
                        );
                    }
                },
            });
    }

    private redirectByRole(): void {
        void this.router.navigate([
            this.auth.isAdvisor() ? '/advisor' : '/customer/book',
        ]);
    }
}
