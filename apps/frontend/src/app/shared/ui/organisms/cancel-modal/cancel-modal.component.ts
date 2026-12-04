import {
    ChangeDetectionStrategy,
    Component,
    input,
    output,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ServiceAppointment } from '../../../../core/models/booking.model';
import { AppButtonComponent } from '../../atoms/app-button/app-button.component';
import { AppIconComponent } from '../../atoms/app-icon/app-icon.component';
import { AlertBannerComponent } from '../../molecules/alert-banner/alert-banner.component';
import { FormFieldComponent } from '../../molecules/form-field/form-field.component';

@Component({
    selector: 'app-cancel-modal',
    standalone: true,
    imports: [
        FormsModule,
        AppButtonComponent,
        AppIconComponent,
        AlertBannerComponent,
        FormFieldComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div
            class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-modal-title"
        >
            <div
                class="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl"
            >
                <div
                    class="flex items-center justify-between border-b border-slate-200 px-6 py-4"
                >
                    <div class="flex items-center gap-2.5">
                        <span
                            class="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600"
                        >
                            <app-icon name="x" size="sm" />
                        </span>
                        <h2
                            id="cancel-modal-title"
                            class="text-base font-semibold text-slate-900"
                        >
                            Cancelar cita ROADSUN
                        </h2>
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

                    <p class="text-sm text-slate-600">
                        ¿Seguro que deseas cancelar la cita de
                        <strong class="font-semibold text-slate-900">{{
                            appointment().serviceNameSnapshot
                        }}</strong
                        >? Esta acción liberará la franja horaria y quedará
                        registrada en el historial.
                    </p>

                    <app-form-field
                        label="Motivo de cancelación (opcional)"
                        forId="cancel-reason"
                    >
                        <textarea
                            id="cancel-reason"
                            rows="3"
                            [ngModel]="reason()"
                            (ngModelChange)="reason.set($event)"
                            placeholder="Ej. El cliente solicitó cambio de fecha"
                            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                        ></textarea>
                    </app-form-field>
                </div>

                <div
                    class="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4"
                >
                    <app-button
                        variant="secondary"
                        [disabled]="submitting()"
                        (clicked)="closed.emit()"
                    >
                        Volver
                    </app-button>
                    <app-button
                        variant="danger"
                        iconLeft="x"
                        [loading]="submitting()"
                        (clicked)="confirm()"
                    >
                        Confirmar cancelación
                    </app-button>
                </div>
            </div>
        </div>
    `,
})
export class CancelModalComponent {
    readonly appointment = input.required<ServiceAppointment>();
    readonly submitting = input<boolean>(false);
    readonly errorMessage = input<string | null>(null);

    readonly confirmed = output<{ reason?: string }>();
    readonly closed = output<void>();

    protected readonly reason = signal<string>('');

    protected confirm(): void {
        const trimmed = this.reason().trim();
        this.confirmed.emit({
            ...(trimmed ? { reason: trimmed } : {}),
        });
    }
}
