import { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    OnInit,
    signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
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
import { DashboardLayoutTemplateComponent } from '../../../../shared/ui/templates/dashboard-layout-template/dashboard-layout-template.component';

const CANCELLABLE_STATUSES: ReadonlySet<AppointmentStatus> = new Set([
    'PENDING',
    'APPROVED',
    'RESCHEDULED',
]);

@Component({
    selector: 'app-customer-appointments-page',
    standalone: true,
    imports: [
        RouterLink,
        AppBadgeComponent,
        AppButtonComponent,
        AppIconComponent,
        AppSpinnerComponent,
        AlertBannerComponent,
        AppointmentDetailPanelComponent,
        CancelModalComponent,
        DashboardLayoutTemplateComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './customer-appointments-page.component.html',
})
export class CustomerAppointmentsPageComponent implements OnInit {
    private readonly api = inject(BookingApiService);

    protected readonly appointments = signal<ServiceAppointment[]>(
        [],
    );
    protected readonly loading = signal<boolean>(true);
    protected readonly errorMessage = signal<string | null>(null);
    protected readonly feedbackMessage = signal<string | null>(null);

    protected readonly selectedDetail =
        signal<ServiceAppointment | null>(null);
    protected readonly loadingDetail = signal<boolean>(false);

    protected readonly cancellingTarget =
        signal<ServiceAppointment | null>(null);
    protected readonly cancelling = signal<boolean>(false);
    protected readonly cancelError = signal<string | null>(null);

    ngOnInit(): void {
        this.loadAppointments();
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

    protected canCancel(appt: ServiceAppointment): boolean {
        return CANCELLABLE_STATUSES.has(appt.status);
    }

    protected openCancelModal(appt: ServiceAppointment): void {
        this.cancelError.set(null);
        this.cancellingTarget.set(appt);
    }

    protected closeCancelModal(): void {
        if (this.cancelling()) return;
        this.cancellingTarget.set(null);
        this.cancelError.set(null);
    }

    protected confirmCancel(payload: { reason?: string }): void {
        const target = this.cancellingTarget();
        if (!target) return;

        this.cancelling.set(true);
        this.cancelError.set(null);

        this.api
            .cancelAppointment(target.id, payload.reason)
            .subscribe({
                next: (updated) => {
                    this.cancelling.set(false);
                    this.cancellingTarget.set(null);
                    this.feedbackMessage.set(
                        `La cita "${updated.serviceNameSnapshot}" fue cancelada correctamente.`,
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
            return err.message || 'Error al consultar citas.';
        }
        return 'Error inesperado.';
    }
}
