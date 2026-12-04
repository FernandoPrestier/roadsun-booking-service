import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from '@angular/core';
import type { AppointmentHistoryEntry } from '../../../../core/models/booking.model';
import { AppBadgeComponent } from '../../atoms/app-badge/app-badge.component';
import { AppIconComponent } from '../../atoms/app-icon/app-icon.component';

const ACTION_LABELS: Record<AppointmentHistoryEntry['action'], string> = {
    CREATED: 'Creada',
    APPROVED: 'Aprobada',
    RESCHEDULED: 'Reprogramada',
    CANCELLED: 'Cancelada',
    REJECTED: 'Rechazada',
    COMPLETED: 'Completada',
};

const ACTION_STATUS_MAP: Record<AppointmentHistoryEntry['action'], string> = {
    CREATED: 'PENDING',
    APPROVED: 'APPROVED',
    RESCHEDULED: 'RESCHEDULED',
    CANCELLED: 'CANCELLED',
    REJECTED: 'REJECTED',
    COMPLETED: 'COMPLETED',
};

interface DiffPair {
    field: string;
    before: string;
    after: string;
}

@Component({
    selector: 'app-history-timeline-item',
    standalone: true,
    imports: [AppBadgeComponent, AppIconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <li class="relative pb-6 pl-7 last:pb-0">
            @if (!isLast()) {
                <span
                    class="absolute bottom-0 left-2.5 top-6 w-px bg-slate-200"
                    aria-hidden="true"
                ></span>
            }

            <span
                class="absolute left-0 top-1 flex h-5 w-5 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600"
                aria-hidden="true"
            >
                <app-icon name="history" size="xs" />
            </span>

            <div class="rounded-xl border border-slate-200 bg-white p-3">
                <div
                    class="flex flex-wrap items-center justify-between gap-2"
                >
                    <div class="flex items-center gap-2">
                        <app-badge
                            [status]="badgeStatus()"
                            [label]="actionLabel()"
                        />
                        <span class="text-xs font-medium text-slate-800">
                            {{ entry().actorNameSnapshot }}
                        </span>
                    </div>
                    <time
                        class="text-xs text-slate-500"
                        [attr.datetime]="entry().createdAt"
                    >
                        {{ formattedDate() }}
                    </time>
                </div>

                @if (diffPairs().length > 0) {
                    <dl
                        class="mt-2.5 space-y-1 border-t border-slate-100 pt-2 text-xs"
                    >
                        @for (diff of diffPairs(); track diff.field) {
                            <div
                                class="flex flex-wrap items-baseline gap-1.5"
                            >
                                <dt
                                    class="font-medium text-slate-600"
                                >
                                    {{ diff.field }}:
                                </dt>
                                <dd class="flex flex-wrap items-center gap-1.5">
                                    @if (diff.before !== '—') {
                                        <span
                                            class="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700 line-through"
                                        >
                                            {{ diff.before }}
                                        </span>
                                        <span
                                            class="text-slate-400"
                                            aria-hidden="true"
                                        >
                                            →
                                        </span>
                                    }
                                    <span
                                        class="rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-800"
                                    >
                                        {{ diff.after }}
                                    </span>
                                </dd>
                            </div>
                        }
                    </dl>
                }
            </div>
        </li>
    `,
})
export class HistoryTimelineItemComponent {
    readonly entry = input.required<AppointmentHistoryEntry>();
    readonly isLast = input<boolean>(false);

    protected readonly actionLabel = computed(
        () => ACTION_LABELS[this.entry().action] ?? this.entry().action,
    );

    protected readonly badgeStatus = computed(
        () => ACTION_STATUS_MAP[this.entry().action] ?? 'PENDING',
    );

    protected readonly formattedDate = computed(() => {
        const raw = this.entry().createdAt;
        const parsed = new Date(raw);
        if (Number.isNaN(parsed.getTime())) return raw;
        return new Intl.DateTimeFormat('es-MX', {
            dateStyle: 'medium',
            timeStyle: 'short',
        }).format(parsed);
    });

    protected readonly diffPairs = computed<DiffPair[]>(() => {
        const prev = this.entry().previousValues ?? {};
        const next = this.entry().newValues ?? {};
        const keys = Array.from(
            new Set([...Object.keys(prev), ...Object.keys(next)]),
        );

        return keys.map((key) => ({
            field: this.humanizeField(key),
            before: this.formatValue(prev[key]),
            after: this.formatValue(next[key]),
        }));
    });

    private humanizeField(key: string): string {
        const labels: Record<string, string> = {
            status: 'Estado',
            startAt: 'Inicio',
            endAt: 'Fin',
            reason: 'Motivo',
            agencyId: 'Agencia',
            serviceNameSnapshot: 'Servicio',
        };
        return labels[key] ?? key;
    }

    private formatValue(val: unknown): string {
        if (val === undefined || val === null || val === '') return '—';
        if (typeof val === 'string') {
            if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val)) {
                const parsed = new Date(val);
                if (!Number.isNaN(parsed.getTime())) {
                    return new Intl.DateTimeFormat('es-MX', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                    }).format(parsed);
                }
            }
            return val;
        }
        if (typeof val === 'number' || typeof val === 'boolean') {
            return String(val);
        }
        return JSON.stringify(val);
    }
}
