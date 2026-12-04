import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
    output,
} from '@angular/core';
import type { Vehicle } from '../../../../core/models/booking.model';
import { AppIconComponent } from '../../atoms/app-icon/app-icon.component';

@Component({
    selector: 'app-vehicle-card',
    standalone: true,
    imports: [AppIconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <button
            type="button"
            [disabled]="!selectable()"
            [attr.aria-pressed]="selectable() ? selected() : null"
            [class]="cardClasses()"
            (click)="onSelect()"
        >
            <div class="flex items-start justify-between gap-3">
                <div class="flex items-start gap-3">
                    <div
                        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                        [class]="iconBoxClasses()"
                    >
                        <app-icon name="car" size="md" />
                    </div>
                    <div class="min-w-0 text-left">
                        <p class="truncate text-sm font-semibold text-slate-900">
                            {{ vehicle().brand.name }}
                            {{ vehicle().model.name }}
                            <span class="font-normal text-slate-500">
                                ({{ vehicle().year.year }})
                            </span>
                        </p>
                        <div
                            class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600"
                        >
                            @if (vehicle().licensePlate; as plate) {
                                <span>
                                    Placas:
                                    <strong class="font-medium text-slate-800">{{
                                        plate
                                    }}</strong>
                                </span>
                            }
                            @if (vehicle().vin; as vin) {
                                <span class="font-mono">
                                    VIN:
                                    <strong class="font-medium text-slate-800">{{
                                        vin
                                    }}</strong>
                                </span>
                            }
                        </div>
                    </div>
                </div>

                @if (selected()) {
                    <span
                        class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white"
                    >
                        <app-icon name="check" size="xs" />
                    </span>
                }
            </div>
        </button>
    `,
})
export class VehicleCardComponent {
    readonly vehicle = input.required<Vehicle>();
    readonly selected = input<boolean>(false);
    readonly selectable = input<boolean>(true);

    readonly selectedChange = output<Vehicle>();

    protected readonly cardClasses = computed(() => {
        const base =
            'w-full rounded-xl border p-3.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1';
        if (!this.selectable()) {
            return `${base} cursor-default border-slate-200 bg-white`;
        }
        if (this.selected()) {
            return `${base} border-slate-900 bg-slate-50 ring-2 ring-slate-900/10`;
        }
        return `${base} border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50/70`;
    });

    protected readonly iconBoxClasses = computed(() =>
        this.selected()
            ? 'border-slate-900 bg-slate-900 text-white'
            : 'border-slate-200 bg-slate-50 text-slate-600',
    );

    protected onSelect(): void {
        if (!this.selectable()) return;
        this.selectedChange.emit(this.vehicle());
    }
}
