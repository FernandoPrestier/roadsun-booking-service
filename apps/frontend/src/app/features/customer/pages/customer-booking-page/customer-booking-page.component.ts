import {
    ChangeDetectionStrategy,
    Component,
    inject,
    signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { ServiceAppointment } from '../../../../core/models/booking.model';
import { AppButtonComponent } from '../../../../shared/ui/atoms/app-button/app-button.component';
import { AlertBannerComponent } from '../../../../shared/ui/molecules/alert-banner/alert-banner.component';
import { BookingWizardComponent } from '../../../../shared/ui/organisms/booking-wizard/booking-wizard.component';
import { DashboardLayoutTemplateComponent } from '../../../../shared/ui/templates/dashboard-layout-template/dashboard-layout-template.component';

@Component({
    selector: 'app-customer-booking-page',
    standalone: true,
    imports: [
        RouterLink,
        AppButtonComponent,
        AlertBannerComponent,
        BookingWizardComponent,
        DashboardLayoutTemplateComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-dashboard-layout-template
            title="Agendar cita de servicio"
            subtitle="Selecciona agencia, vehículo, servicio y franja horaria disponible en ROADSUN"
        >
            <div headerActions>
                <a routerLink="/customer/appointments">
                    <app-button variant="secondary" iconLeft="calendar">
                        Ver mis citas
                    </app-button>
                </a>
            </div>

            @if (createdAppointment(); as created) {
                <div class="space-y-4">
                    <app-alert-banner
                        variant="success"
                        title="¡Cita registrada con éxito en ROADSUN!"
                        [message]="
                            'Tu cita para ' +
                            created.serviceNameSnapshot +
                            ' ha sido reservada y está pendiente de confirmación.'
                        "
                    />
                    <div
                        class="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                        <app-button
                            variant="primary"
                            iconLeft="calendar"
                            (clicked)="goToMyAppointments()"
                        >
                            Ir a mis citas
                        </app-button>
                        <app-button
                            variant="secondary"
                            iconLeft="plus"
                            (clicked)="resetForAnother()"
                        >
                            Agendar otra cita
                        </app-button>
                    </div>
                </div>
            } @else {
                <app-booking-wizard
                    (appointmentCreated)="onAppointmentCreated($event)"
                />
            }
        </app-dashboard-layout-template>
    `,
})
export class CustomerBookingPageComponent {
    private readonly router = inject(Router);

    protected readonly createdAppointment = signal<ServiceAppointment | null>(
        null,
    );

    protected onAppointmentCreated(appointment: ServiceAppointment): void {
        this.createdAppointment.set(appointment);
    }

    protected goToMyAppointments(): void {
        void this.router.navigate(['/customer/appointments']);
    }

    protected resetForAnother(): void {
        this.createdAppointment.set(null);
    }
}
