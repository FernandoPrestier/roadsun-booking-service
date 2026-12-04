import {
    ChangeDetectionStrategy,
    Component,
    inject,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { AppBadgeComponent } from '../../atoms/app-badge/app-badge.component';
import { AppButtonComponent } from '../../atoms/app-button/app-button.component';
import { AppIconComponent } from '../../atoms/app-icon/app-icon.component';

@Component({
    selector: 'app-navbar',
    standalone: true,
    imports: [
        RouterLink,
        RouterLinkActive,
        AppBadgeComponent,
        AppButtonComponent,
        AppIconComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <header
            class="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur"
        >
            <div
                class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8"
            >
                <div class="flex items-center gap-6">
                    <a
                        [routerLink]="
                            auth.isAdvisor()
                                ? '/advisor'
                                : '/customer/book'
                        "
                        class="flex items-center gap-2.5 text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                    >
                        <span
                            class="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white"
                        >
                            <app-icon name="car" size="md" />
                        </span>
                        <div class="leading-tight">
                            <span
                                class="block text-base font-bold tracking-wider text-slate-900"
                            >
                                ROADSUN
                            </span>
                            <span class="block text-[11px] text-slate-500">
                                Citas de Servicio
                            </span>
                        </div>
                    </a>

                    @if (auth.isAuthenticated()) {
                        <nav
                            class="flex items-center gap-1"
                            aria-label="Navegación principal"
                        >
                            @if (auth.isCustomer()) {
                                <a
                                    routerLink="/customer/book"
                                    routerLinkActive="bg-slate-900 text-white hover:bg-slate-900 hover:text-white"
                                    class="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                                >
                                    <app-icon name="plus" size="sm" />
                                    <span>Agendar cita</span>
                                </a>
                                <a
                                    routerLink="/customer/appointments"
                                    routerLinkActive="bg-slate-900 text-white hover:bg-slate-900 hover:text-white"
                                    class="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                                >
                                    <app-icon name="calendar" size="sm" />
                                    <span>Mis citas</span>
                                </a>
                            }

                            @if (auth.isAdvisor()) {
                                <a
                                    routerLink="/advisor"
                                    routerLinkActive="bg-slate-900 text-white hover:bg-slate-900 hover:text-white"
                                    class="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                                >
                                    <app-icon name="wrench" size="sm" />
                                    <span>Tablero de citas</span>
                                </a>
                            }
                        </nav>
                    }
                </div>

                @if (auth.user(); as currentUser) {
                    <div class="flex items-center gap-3">
                        <div
                            class="hidden items-center gap-2.5 sm:flex"
                        >
                            <app-badge
                                [tone]="
                                    auth.isAdvisor() ? 'info' : 'neutral'
                                "
                                [label]="
                                    auth.isAdvisor()
                                        ? 'Asesor'
                                        : 'Cliente'
                                "
                                [dot]="false"
                            />
                            <div class="text-right leading-tight">
                                <p
                                    class="text-sm font-medium text-slate-900"
                                >
                                    {{ currentUser.name }}
                                </p>
                                <p class="text-xs text-slate-500">
                                    {{ currentUser.email }}
                                </p>
                            </div>
                        </div>

                        <app-button
                            variant="secondary"
                            size="sm"
                            iconLeft="logout"
                            (clicked)="auth.logout()"
                        >
                            Cerrar sesión
                        </app-button>
                    </div>
                }
            </div>
        </header>
    `,
})
export class NavbarComponent {
    protected readonly auth = inject(AuthService);
}
