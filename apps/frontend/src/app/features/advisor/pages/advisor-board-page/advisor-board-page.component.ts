import { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    OnInit,
    signal,
} from '@angular/core';
import type {
    AppointmentStatus,
    ServiceAppointment,
} from '../../../../core/models/booking.model';
import { BookingApiService } from '../../../../core/services/booking-api.service';
import { AppBadgeComponent } from '../../../../shared/ui/atoms/app-badge/app-badge.component';
import { AppButtonComponent } from '../../../../shared/ui/atoms/app-button/app-button.component';
import { AppIconComponent } from '../../../../shared/ui/atoms/app-icon/app-icon.component';
import { AppSpinnerComponent } from '../../../../shared/ui/atoms/app-spinner/app-spinner.component';
import { AlertBannerComponent } from '../../../../shared/ui/molecules/alert-banner/alert-banner.component';
import { AppointmentDetailPanelComponent } from '../../../../shared/ui/organisms/appointment-detail-panel/appointment-detail-panel.component';
import { CancelModalComponent } from '../../../../shared/ui/organisms/cancel-modal/cancel-modal.component';
import { RescheduleModalComponent } from '../../../../shared/ui/organisms/reschedule-modal/reschedule-modal.component';
import { DashboardLayoutTemplateComponent } from '../../../../shared/ui/templates/dashboard-layout-template/dashboard-layout-template.component';

type StatusFilter = 'ALL' | AppointmentStatus;

const FILTER_OPTIONS: Array<{ value: StatusFilter; label: string }> =
    [
        { value: 'ALL', label: 'Todas' },
        { value: 'PENDING', label: 'Pendientes' },
        { value: 'APPROVED', label: 'Aprobadas' },
        { value: 'RESCHEDULED', label: 'Reprogramadas' },
        { value: 'COMPLETED', label: 'Completadas' },
        { value: 'CANCELLED', label: 'Canceladas' },
        { value: 'REJECTED', label: 'Rechazadas' },
    ];

const MUTABLE_STATUSES: ReadonlySet<AppointmentStatus> = new Set([
    'PENDING',
    'APPROVED',
    'RESCHEDULED',
]);

@Component({
    selector: 'app-advisor-board-page',
    standalone: true,
    imports: [
        AppBadgeComponent,
        AppButtonComponent,
        AppIconComponent,
        AppSpinnerComponent,
        AlertBannerComponent,
        AppointmentDetailPanelComponent,
        CancelModalComponent,
        RescheduleModalComponent,
        DashboardLayoutTemplateComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './advisor-board-page.component.html',
})
export class AdvisorBoardPageComponent implements OnInit {
    private readonly api = inject(BookingApiService);

    protected readonly filterOptions = FILTER_OPTIONS;
    protected readonly activeFilter = signal<StatusFilter>('ALL');

    protected readonly appointments = signal<ServiceAppointment[]>(
        [],
    );
    protected readonly loading = signal<boolean>(true);
    protected readonly runningWorker = signal<boolean>(false);
    protected readonly approvingId = signal<string | null>(null);

    protected readonly errorMessage = signal<string | null>(null);
    protected readonly feedbackMessage = signal<string | null>(null);

    protected readonly selectedDetail =
        signal<ServiceAppointment | null>(null);
    protected readonly loadingDetail = signal<boolean>(false);

    protected readonly rescheduleTarget =
        signal<ServiceAppointment | null>(null);
    protected readonly rescheduling = signal<boolean>(false);
    protected readonly rescheduleError = signal<string | null>(null);

    protected readonly cancelTarget =
        signal<ServiceAppointment | null>(null);
    protected readonly cancelling = signal<boolean>(false);
    protected readonly cancelError = signal<string | null>(null);

    protected readonly filteredAppointments = computed(() => {
        const filter = this.activeFilter();
        const all = this.appointments();
        if (filter === 'ALL') return all;
        return all.filter((appt) => appt.status === filter);
    });

    ngOnInit(): void {
        this.loadAppointments();
    }

    protected countByFilter(filter: StatusFilter): number {
        const all = this.appointments();
        if (filter === 'ALL') return all.length;
        return all.filter((appt) => appt.status === filter).length;
    }

    protected loadAppointments(): void {
        this.loading.set(true);
        this.errorMessage.set(null);

        this.api.getAppointments().subscribe({
            next: (list) => {
                this.appointments.set(list);
                this.loading.set(false);
            },
            error: (err: unknown) => {
                this.loading.set(false);
                this.errorMessage.set(this.extractError(err));
            },
        });
    }

    protected runWorker(): void {
        this.runningWorker.set(true);
        this.errorMessage.set(null);

        this.api.triggerWorkerNow().subscribe({
            next: () => {
                this.runningWorker.set(false);
                this.feedbackMessage.set(
                    'Cola de recordatorios e integración con taller procesada.',
                );
                this.loadAppointments();
                const current = this.selectedDetail();
                if (current) {
                    this.openDetail(current);
                }
            },
            error: (err: unknown) => {
                this.runningWorker.set(false);
                this.errorMessage.set(this.extractError(err));
            },
        });
    }

    protected canApprove(appt: ServiceAppointment): boolean {
        return appt.status === 'PENDING';
    }

    protected canMutate(appt: ServiceAppointment): boolean {
        return MUTABLE_STATUSES.has(appt.status);
    }

    protected approve(appt: ServiceAppointment): void {
        this.approvingId.set(appt.id);
        this.errorMessage.set(null);

        this.api.approveAppointment(appt.id).subscribe({
            next: (updated) => {
                this.approvingId.set(null);
                this.feedbackMessage.set(
                    `Cita "${updated.serviceNameSnapshot}" aprobada.`,
                );
                this.loadAppointments();
                if (this.selectedDetail()?.id === updated.id) {
                    this.openDetail(updated);
                }
            },
            error: (err: unknown) => {
                this.approvingId.set(null);
                this.errorMessage.set(this.extractError(err));
            },
        });
    }

    protected openDetail(appt: ServiceAppointment): void {
        this.selectedDetail.set(appt);
        this.loadingDetail.set(true);

        this.api.getAppointmentById(appt.id).subscribe({
            next: (full) => {
                this.selectedDetail.set(full);
                this.loadingDetail.set(false);
            },
            error: (err: unknown) => {
                this.loadingDetail.set(false);
                this.errorMessage.set(this.extractError(err));
            },
        });
    }

    protected openReschedule(appt: ServiceAppointment): void {
        this.rescheduleError.set(null);
        this.rescheduleTarget.set(appt);
    }

    protected closeReschedule(): void {
        if (this.rescheduling()) return;
        this.rescheduleTarget.set(null);
        this.rescheduleError.set(null);
    }

    protected confirmReschedule(payload: {
        newStartAt: string;
        reason?: string;
    }): void {
        const target = this.rescheduleTarget();
        if (!target) return;

        this.rescheduling.set(true);
        this.rescheduleError.set(null);

        this.api
            .rescheduleAppointment(
                target.id,
                payload.newStartAt,
                payload.reason,
            )
            .subscribe({
                next: (updated) => {
                    this.rescheduling.set(false);
                    this.rescheduleTarget.set(null);
                    this.feedbackMessage.set(
                        `Cita "${updated.serviceNameSnapshot}" reprogramada.`,
                    );
                    this.loadAppointments();
                    if (this.selectedDetail()?.id === updated.id) {
                        this.openDetail(updated);
                    }
                },
                error: (err: unknown) => {
                    this.rescheduling.set(false);
                    this.rescheduleError.set(this.extractError(err));
                },
            });
    }

    protected openCancel(appt: ServiceAppointment): void {
        this.cancelError.set(null);
        this.cancelTarget.set(appt);
    }

    protected closeCancel(): void {
        if (this.cancelling()) return;
        this.cancelTarget.set(null);
        this.cancelError.set(null);
    }

    protected confirmCancel(payload: { reason?: string }): void {
        const target = this.cancelTarget();
        if (!target) return;

        this.cancelling.set(true);
        this.cancelError.set(null);

        this.api
            .cancelAppointment(target.id, payload.reason)
            .subscribe({
                next: (updated) => {
                    this.cancelling.set(false);
                    this.cancelTarget.set(null);
                    this.feedbackMessage.set(
                        `Cita "${updated.serviceNameSnapshot}" cancelada.`,
                    );
                    this.loadAppointments();
                    if (this.selectedDetail()?.id === updated.id) {
                        this.openDetail(updated);
                    }
                },
                error: (err: unknown) => {
                    this.cancelling.set(false);
                    this.cancelError.set(this.extractError(err));
                },
            });
    }

    protected formatDateTime(iso: string): string {
        const parsed = new Date(iso);
        if (Number.isNaN(parsed.getTime())) return iso;
        return new Intl.DateTimeFormat('es-MX', {
            dateStyle: 'medium',
            timeStyle: 'short',
        }).format(parsed);
    }

    private extractError(err: unknown): string {
        if (err instanceof HttpErrorResponse) {
            const msg = (err.error as { message?: string | string[] })
                ?.message;
            if (Array.isArray(msg)) return msg.join(', ');
            if (typeof msg === 'string') return msg;
            return err.message || 'Error en la operación.';
        }
        return 'Ocurrió un error inesperado.';
    }
}
