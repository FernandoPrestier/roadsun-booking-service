import {
    ChangeDetectionStrategy,
    Component,
    input,
} from '@angular/core';
import { AppIconComponent } from '../../atoms/app-icon/app-icon.component';

@Component({
    selector: 'app-auth-layout-template',
    standalone: true,
    imports: [AppIconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div
            class="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10 sm:px-6 lg:px-8"
        >
            <div class="mx-auto w-full max-w-md space-y-6">
                <div class="flex flex-col items-center text-center">
                    <div
                        class="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm"
                    >
                        <app-icon name="car" size="lg" />
                    </div>
                    <h1
                        class="mt-3 text-2xl font-bold tracking-wider text-slate-900"
                    >
                        ROADSUN
                    </h1>
                    @if (subtitle(); as sub) {
                        <p class="mt-1 text-sm text-slate-600">
                            {{ sub }}
                        </p>
                    }
                </div>

                <main
                    class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
                >
                    <ng-content />
                </main>

                <p class="text-center text-xs text-slate-500">
                    ROADSUN · Plataforma Multiagencia de Citas de Servicio
                </p>
            </div>
        </div>
    `,
})
export class AuthLayoutTemplateComponent {
    readonly subtitle = input<string>(
        'Portal de citas de servicio automotriz',
    );
}
