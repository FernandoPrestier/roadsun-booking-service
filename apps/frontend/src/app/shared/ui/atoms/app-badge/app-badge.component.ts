import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from '@angular/core';
import type {
    AppointmentStatus,
    NotificationEntry,
    WorkshopRequestEntry,
} from '../../../../core/models/booking.model';

export type AppBadgeTone =
    | 'neutral'
    | 'info'
    | 'success'
    | 'warning'
    | 'danger';

export type AppBadgeStatus =
    | AppointmentStatus
    | NotificationEntry['status']
    | WorkshopRequestEntry['status'];

const STATUS_META: Record<
    string,
    { label: string; tone: AppBadgeTone }
> = {
    PENDING: { label: 'Pendiente', tone: 'warning' },
    APPROVED: { label: 'Aprobada', tone: 'success' },
    RESCHEDULED: { label: 'Reprogramada', tone: 'info' },
    CANCELLED: { label: 'Cancelada', tone: 'danger' },
    COMPLETED: { label: 'Completada', tone: 'success' },
    REJECTED: { label: 'Rechazada', tone: 'danger' },
    SENT: { label: 'Enviado', tone: 'success' },
    PROCESSING: { label: 'Procesando', tone: 'info' },
    FAILED: { label: 'Fallido', tone: 'danger' },
};

const TONE_CLASSES: Record<AppBadgeTone, string> = {
    neutral: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    info: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    warning: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    danger: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

const DOT_CLASSES: Record<AppBadgeTone, string> = {
    neutral: 'bg-slate-500',
    info: 'bg-sky-500',
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
};

@Component({
    selector: 'app-badge',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <span [class]="badgeClasses()">
            @if (dot()) {
                <span
                    class="h-1.5 w-1.5 rounded-full"
                    [class]="dotClass()"
                    aria-hidden="true"
                ></span>
            }
            @if (resolvedLabel(); as text) {
                {{ text }}
            } @else {
                <ng-content />
            }
        </span>
    `,
})
export class AppBadgeComponent {
    readonly status = input<string | undefined>(undefined);
    readonly label = input<string | undefined>(undefined);
    readonly tone = input<AppBadgeTone | undefined>(undefined);
    readonly dot = input<boolean>(true);

    protected readonly resolvedTone = computed<AppBadgeTone>(() => {
        const explicitTone = this.tone();
        if (explicitTone) return explicitTone;

        const key = this.status();
        if (key && key in STATUS_META) {
            return STATUS_META[key].tone;
        }
        return 'neutral';
    });

    protected readonly resolvedLabel = computed<string | null>(() => {
        const explicitLabel = this.label();
        if (explicitLabel) return explicitLabel;

        const key = this.status();
        if (key && key in STATUS_META) {
            return STATUS_META[key].label;
        }
        return key ?? null;
    });

    protected readonly badgeClasses = computed(() => {
        const base =
            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset';
        return `${base} ${TONE_CLASSES[this.resolvedTone()]}`;
    });

    protected readonly dotClass = computed(
        () => DOT_CLASSES[this.resolvedTone()],
    );
}
