import { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    effect,
    inject,
    input,
    output,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import type {
    ServiceAppointment,
    TimeSlot,
} from '../../../../core/models/booking.model';
import { BookingApiService } from '../../../../core/services/booking-api.service';
import { AppButtonComponent } from '../../atoms/app-button/app-button.component';
import { AppIconComponent } from '../../atoms/app-icon/app-icon.component';
import { AppSpinnerComponent } from '../../atoms/app-spinner/app-spinner.component';
import { AlertBannerComponent } from '../../molecules/alert-banner/alert-banner.component';
import { FormFieldComponent } from '../../molecules/form-field/form-field.component';
import { SlotPillComponent } from '../../molecules/slot-pill/slot-pill.component';

@Component({
    selector: 'app-reschedule-modal',
    standalone: true,
    imports: [
        FormsModule,
        AppButtonComponent,
        AppIconComponent,
        AppSpinnerComponent,
        AlertBannerComponent,
        FormFieldComponent,
        SlotPillComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div
            class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reschedule-modal-title"
        >
            <div
                class="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-xl"
            >
                <div
                    class="flex items-center justify-between border-b border-slate-200 px-6 py-4"
                >
                    <div class="flex items-center gap-2.5">
                        <span
                            class="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
                        >
                            <app-icon name="calendar" size="sm" />
                        </span>
                        <div>
                            <h2
                                id="reschedule-modal-title"
                                class="text-base font-semibold text-slate-900"
                            >
                                Reprogramar cita ROADSUN
                            </h2>
                            <p class="text-xs text-slate-500">
                                {{ appointment().serviceNameSnapshot }} ·
                                {{ appointment().customer?.name }}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        class="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        aria-label="Cerrar modal"
                        [disabled]="submitting()"
                        (click)="closed.emit()"
                    >
                        <app-icon name="x" size="md" />
                    </button>
                </div>

                <div class="space-y-4 p-6">
                    @if (errorMessage(); as err) {
                        <app-alert-banner
                            variant="error"
                            [message]="err"
                        />
                    }

                    @if (slotsError(); as sErr) {
                        <app-alert-banner
                            variant="error"
                            [message]="sErr"
                        />
                    }

                    <div class="grid gap-4 sm:grid-cols-2">
                        <app-form-field
                            label="Nueva fecha"
                            forId="reschedule-date"
                            [required]="true"
                        >
                            <input
                                id="reschedule-date"
                                type="date"
                                [min]="minDate"
                                [ngModel]="selectedDate()"
                                (ngModelChange)="onDateChange($event)"
                                class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                            />
                        </app-form-field>

                        <app-form-field
                            label="Motivo (opcional)"
                            forId="reschedule-reason"
                        >
                            <input
                                id="reschedule-reason"
                                type="text"
                                [ngModel]="reason()"
                                (ngModelChange)="reason.set($event)"
                                placeholder="Ej. Solicitud del cliente"
                                class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                            />
                        </app-form-field>
                    </div>

                    <div class="space-y-2">
                        <p class="text-sm font-medium text-slate-700">
                            Franjas disponibles
                        </p>
                        @if (loadingSlots()) {
                            <div
                                class="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600"
                            >
                                <app-spinner size="sm" />
                                <span>Consultando horarios...</span>
                            </div>
                        } @else if (slotsReason(); as info) {
                            <app-alert-banner
                                variant="warning"
                                [message]="info"
                            />
                        } @else if (slots().length === 0) {
                            <app-alert-banner
                                variant="info"
                                message="No hay franjas para la fecha seleccionada."
                            />
                        } @else {
                            <div
                                class="grid max-h-56 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3"
                            >
                                @for (slot of slots(); track slot.startAt) {
                                    <app-slot-pill
                                        [slot]="slot"
                                        [selected]="
                                            selectedSlot()?.startAt ===
                                            slot.startAt
                                        "
                                        (selectedChange)="
                                            selectedSlot.set($event)
                                        "
                                    />
                                }
                            </div>
                        }
                    </div>
                </div>

                <div
                    class="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4"
                >
                    <app-button
                        variant="secondary"
                        [disabled]="submitting()"
                        (clicked)="closed.emit()"
                    >
                        Cancelar
                    </app-button>
                    <app-button
                        variant="primary"
                        iconLeft="check"
                        [disabled]="!selectedSlot()"
                        [loading]="submitting()"
                        (clicked)="submit()"
                    >
                        Guardar nuevo horario
                    </app-button>
                </div>
            </div>
        </div>
    `,
})
export class RescheduleModalComponent {
    private readonly api = inject(BookingApiService);

    readonly appointment = input.required<ServiceAppointment>();
    readonly submitting = input<boolean>(false);
    readonly errorMessage = input<string | null>(null);

    readonly confirmed = output<{ newStartAt: string; reason?: string }>();
    readonly closed = output<void>();

    protected readonly minDate = this.formatIsoDate(new Date());
    protected readonly selectedDate = signal<string>(this.minDate);
    protected readonly reason = signal<string>('');
    protected readonly loadingSlots = signal<boolean>(false);
    protected readonly slots = signal<TimeSlot[]>([]);
    protected readonly slotsReason = signal<string | null>(null);
    protected readonly slotsError = signal<string | null>(null);
    protected readonly selectedSlot = signal<TimeSlot | null>(null);

    constructor() {
        effect(() => {
            const appt = this.appointment();
            const initialDate = appt.startAt.slice(0, 10) || this.minDate;
            this.selectedDate.set(initialDate);
            this.selectedSlot.set(null);
            this.fetchSlots(appt, initialDate);
        });
    }

    protected onDateChange(date: string): void {
        this.selectedDate.set(date);
        this.selectedSlot.set(null);
        this.fetchSlots(this.appointment(), date);
    }

    protected submit(): void {
        const slot = this.selectedSlot();
        if (!slot) return;
        const trimmedReason = this.reason().trim();
        this.confirmed.emit({
            newStartAt: slot.startAt,
            ...(trimmedReason ? { reason: trimmedReason } : {}),
        });
    }

    private fetchSlots(appt: ServiceAppointment, date: string): void {
        this.loadingSlots.set(true);
        this.slotsError.set(null);
        this.slotsReason.set(null);

        this.api
            .getAvailableSlots(appt.agencyId, date, appt.agencyServiceId)
            .subscribe({
                next: (res) => {
                    this.slots.set(res.slots);
                    this.slotsReason.set(res.reason ?? null);
                    this.loadingSlots.set(false);
                },
                error: (err: unknown) => {
                    this.slots.set([]);
                    this.loadingSlots.set(false);
                    if (err instanceof HttpErrorResponse) {
                        const msg = (err.error as { message?: string })
                            ?.message;
                        this.slotsError.set(
                            msg ?? 'No se pudieron consultar los horarios.',
                        );
                    } else {
                        this.slotsError.set(
                            'No se pudieron consultar los horarios.',
                        );
                    }
                },
            });
    }

    private formatIsoDate(date: Date): string {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
}
