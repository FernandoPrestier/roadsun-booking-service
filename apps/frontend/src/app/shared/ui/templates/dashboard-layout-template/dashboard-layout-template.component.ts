import {
    ChangeDetectionStrategy,
    Component,
    input,
} from '@angular/core';
import { NavbarComponent } from '../../organisms/navbar/navbar.component';

@Component({
    selector: 'app-dashboard-layout-template',
    standalone: true,
    imports: [NavbarComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="min-h-screen bg-slate-50">
            <app-navbar />

            <main
                class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
            >
                <div
                    class="mb-6 flex flex-wrap items-center justify-between gap-4"
                >
                    <div>
                        <h1
                            class="text-2xl font-bold tracking-tight text-slate-900"
                        >
                            {{ title() }}
                        </h1>
                        @if (subtitle(); as sub) {
                            <p class="mt-1 text-sm text-slate-600">
                                {{ sub }}
                            </p>
                        }
                    </div>

                    <div class="flex flex-wrap items-center gap-2">
                        <ng-content select="[headerActions]" />
                    </div>
                </div>

                <ng-content />
            </main>
        </div>
    `,
})
export class DashboardLayoutTemplateComponent {
    readonly title = input.required<string>();
    readonly subtitle = input<string | undefined>(undefined);
}
