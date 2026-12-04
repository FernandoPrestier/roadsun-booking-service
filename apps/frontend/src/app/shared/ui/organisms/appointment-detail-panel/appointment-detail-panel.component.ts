import {
    ChangeDetectionStrategy,
    Component,
    input,
    output,
} from '@angular/core';
import type { ServiceAppointment } from '../../../../core/models/booking.model';
import { AppBadgeComponent } from '../../atoms/app-badge/app-badge.component';
import { AppButtonComponent } from '../../atoms/app-button/app-button.component';
import { AppIconComponent } from '../../atoms/app-icon/app-icon.component';
import { AppSpinnerComponent } from '../../atoms/app-spinner/app-spinner.component';
import { AlertBannerComponent } from '../../molecules/alert-banner/alert-banner.component';
import { HistoryTimelineItemComponent } from '../../molecules/history-timeline-item/history-timeline-item.component';

@Component({
    selector: 'app-appointment-detail-panel',
    standalone: true,
    imports: [
        AppBadgeComponent,
        AppButtonComponent,
        AppIconComponent,
        AppSpinnerComponent,
        AlertBannerComponent,
        HistoryTimelineItemComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <aside
            class="rounded-2xl border border-slate-200 bg-white shadow-sm"
            aria-label="Detalle de cita"
        >
            <div
                class="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4"
            >
                <div>
                    <p
                        class="text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                        Detalle de cita ROADSUN
                    </p>
                    <h3 class="mt-0.5 text-base font-semibold text-slate-900">
                        {{ appointment().serviceNameSnapshot }}
                    </h3>
                </div>

                <div class="flex items-center gap-2">
                    <app-badge [status]="appointment().status" />
                    @if (closable()) {
                        <app-button
                            variant="ghost"
                            size="sm"
                            iconLeft="x"
                            (clicked)="closed.emit()"
                        >
                            Cerrar
                        </app-button>
                    }
                </div>
            </div>

            @if (loading()) {
                <div
                    class="flex items-center justify-center gap-2 p-8 text-sm text-slate-600"
                >
                    <app-spinner size="sm" />
                    <span>Actualizando historial y estados...</span>
                </div>
            } @else {
                <div class="space-y-6 p-5">
                    <!-- General info -->
                    <dl
                        class="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2"
                    >
                        <div>
                            <dt class="text-xs text-slate-500">Agencia</dt>
                            <dd class="font-medium text-slate-900">
                                {{ appointment().agency?.name ?? '—' }}
                            </dd>
                        </div>
                        <div>
                            <dt class="text-xs text-slate-500">Fecha y hora</dt>
                            <dd class="font-medium text-slate-900">
                                {{ formatDateTime(appointment().startAt) }}
                                ({{ appointment().durationMinutes }} min)
                            </dd>
                        </div>
                        @if (appointment().customer; as customer) {
                            <div>
                                <dt class="text-xs text-slate-500">Cliente</dt>
                                <dd class="font-medium text-slate-900">
                                    {{ customer.name }}
                                </dd>
                                <dd class="text-xs text-slate-500">
                                    {{ customer.email }} · {{ customer.phone }}
                                </dd>
                            </div>
                        }
                        @if (appointment().vehicle; as vehicle) {
                            <div>
                                <dt class="text-xs text-slate-500">
                                    Vehículo
                                </dt>
                                <dd class="font-medium text-slate-900">
                                    {{ vehicle.brand.name }}
                                    {{ vehicle.model.name }}
                                    ({{ vehicle.year.year }})
                                </dd>
                                <dd class="text-xs text-slate-500">
                                    @if (vehicle.licensePlate) {
                                        Placas: {{ vehicle.licensePlate }}
                                    }
                                    @if (vehicle.vin) {
                                        · VIN: {{ vehicle.vin }}
                                    }
                                </dd>
                            </div>
                        }
                    </dl>

                    <!-- Simulated Reminder Notifications -->
                    <section class="space-y-2.5">
                        <div class="flex items-center gap-2">
                            <app-icon
                                name="bell"
                                size="sm"
                                customClass="text-slate-600"
                            />
                            <h4 class="text-sm font-semibold text-slate-900">
                                Recordatorios simulados
                            </h4>
                        </div>

                        @if (
                            (appointment().notifications?.length ?? 0) === 0
                        ) {
                            <p
                                class="rounded-xl border border-dashed border-slate-200 px-3.5 py-3 text-xs text-slate-500"
                            >
                                Sin recordatorios registrados aún.
                            </p>
                        } @else {
                            <div class="space-y-2">
                                @for (
                                    notif of appointment().notifications ?? [];
                                    track notif.id
                                ) {
                                    <div
                                        class="rounded-xl border border-slate-200 p-3 text-xs"
                                    >
                                        <div
                                            class="flex flex-wrap items-center justify-between gap-2"
                                        >
                                            <div class="flex items-center gap-2">
                                                <app-badge
                                                    [status]="notif.status"
                                                />
                                                <span
                                                    class="font-medium text-slate-800"
                                                >
                                                    Canal: {{ notif.channel }}
                                                </span>
                                            </div>
                                            <span class="text-slate-500">
                                                Intentos: {{ notif.attempts }}
                                                @if (notif.sentAt) {
                                                    ·
                                                    {{
                                                        formatDateTime(
                                                            notif.sentAt
                                                        )
                                                    }}
                                                }
                                            </span>
                                        </div>
                                        @if (notif.subject) {
                                            <p
                                                class="mt-1.5 font-medium text-slate-800"
                                            >
                                                {{ notif.subject }}
                                            </p>
                                        }
                                        <p class="mt-1 text-slate-600">
                                            {{ notif.message }}
                                        </p>
                                    </div>
                                }
                            </div>
                        }
                    </section>

                    <!-- Workshop Integration -->
                    <section class="space-y-2.5">
                        <div class="flex items-center gap-2">
                            <app-icon
                                name="wrench"
                                size="sm"
                                customClass="text-slate-600"
                            />
                            <h4 class="text-sm font-semibold text-slate-900">
                                Integración con taller
                            </h4>
                        </div>

                        @if (
                            (appointment().workshopRequests?.length ?? 0) === 0
                        ) {
                            <p
                                class="rounded-xl border border-dashed border-slate-200 px-3.5 py-3 text-xs text-slate-500"
                            >
                                Aún no se ha enviado solicitud al sistema de
                                taller.
                            </p>
                        } @else {
                            <div class="space-y-2">
                                @for (
                                    req of appointment().workshopRequests ?? [];
                                    track req.id
                                ) {
                                    <div
                                        class="rounded-xl border border-slate-200 p-3 text-xs"
                                    >
                                        <div
                                            class="flex flex-wrap items-center justify-between gap-2"
                                        >
                                            <app-badge [status]="req.status" />
                                            <span class="text-slate-500">
                                                Intentos: {{ req.attempts }}
                                                @if (req.processedAt) {
                                                    · Procesado:
                                                    {{
                                                        formatDateTime(
                                                            req.processedAt
                                                        )
                                                    }}
                                                }
                                            </span>
                                        </div>
                                        @if (req.lastError) {
                                            <div class="mt-2">
                                                <app-alert-banner
                                                    variant="warning"
                                                    title="Error temporal de taller"
                                                    [message]="req.lastError"
                                                />
                                            </div>
                                        }
                                    </div>
                                }
                            </div>
                        }
                    </section>

                    <!-- Immutable History -->
                    <section class="space-y-3">
                        <div class="flex items-center gap-2">
                            <app-icon
                                name="history"
                                size="sm"
                                customClass="text-slate-600"
                            />
                            <h4 class="text-sm font-semibold text-slate-900">
                                Historial inmutable de cambios
                            </h4>
                        </div>

                        @if ((appointment().history?.length ?? 0) === 0) {
                            <p
                                class="rounded-xl border border-dashed border-slate-200 px-3.5 py-3 text-xs text-slate-500"
                            >
                                Sin movimientos registrados en el historial.
                            </p>
                        } @else {
                            <ol class="space-y-0">
                                @for (
                                    item of appointment().history ?? [];
                                    track item.id;
                                    let last = $last
                                ) {
                                    <app-history-timeline-item
                                        [entry]="item"
                                        [isLast]="last"
                                    />
                                }
                            </ol>
                        }
                    </section>
                </div>
            }
        </aside>
    `,
})
export class AppointmentDetailPanelComponent {
    readonly appointment = input.required<ServiceAppointment>();
    readonly loading = input<boolean>(false);
    readonly closable = input<boolean>(false);

    readonly closed = output<void>();

    protected formatDateTime(iso: string): string {
        const parsed = new Date(iso);
        if (Number.isNaN(parsed.getTime())) return iso;
        return new Intl.DateTimeFormat('es-MX', {
            dateStyle: 'medium',
            timeStyle: 'short',
        }).format(parsed);
    }
}
