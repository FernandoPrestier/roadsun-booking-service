import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
    output,
} from '@angular/core';
import type { TimeSlot } from '../../../../core/models/booking.model';
import { AppIconComponent } from '../../atoms/app-icon/app-icon.component';

@Component({
    selector: 'app-slot-pill',
    standalone: true,
    imports: [AppIconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <button
            type="button"
            [disabled]="!slot().available"
            [attr.aria-pressed]="selected()"
            [class]="buttonClasses()"
            (click)="selectSlot()"
        >
            <span class="inline-flex items-center gap-1.5 font-medium">
                <app-icon name="clock" size="xs" />
                <span>{{ formattedRange() }}</span>
            </span>
            <span class="text-[11px] font-medium">
                @if (!slot().available) {
                    Ocupada
                } @else if (selected()) {
                    Seleccionada
                } @else {
                    Disponible
                }
            </span>
        </button>
    `,
})
export class SlotPillComponent {
    readonly slot = input.required<TimeSlot>();
    readonly selected = input<boolean>(false);
    readonly timeZone = input<string | undefined>(undefined);

    readonly selectedChange = output<TimeSlot>();

    protected readonly formattedRange = computed(() => {
        const current = this.slot();
        return `${this.formatTime(current.startAt)} - ${this.formatTime(current.endAt)}`;
    });

    protected readonly buttonClasses = computed(() => {
        const base =
            'flex w-full flex-col items-start justify-between gap-1 rounded-xl border px-3.5 py-2.5 text-left text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1';

        if (!this.slot().available) {
            return `${base} cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through`;
        }

        if (this.selected()) {
            return `${base} border-slate-900 bg-slate-900 text-white shadow-sm`;
        }

        return `${base} border-slate-200 bg-white text-slate-800 hover:border-slate-900 hover:bg-slate-50`;
    });

    protected selectSlot(): void {
        if (!this.slot().available) return;
        this.selectedChange.emit(this.slot());
    }

    private formatTime(isoDate: string): string {
        const date = new Date(isoDate);
        if (Number.isNaN(date.getTime())) return isoDate;
        const tz = this.timeZone();
        return new Intl.DateTimeFormat('es-MX', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            ...(tz ? { timeZone: tz } : {}),
        }).format(date);
    }
}
