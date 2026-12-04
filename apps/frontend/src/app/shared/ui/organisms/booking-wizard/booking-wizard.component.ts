import { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    OnInit,
    output,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import type {
    Agency,
    AgencyServiceItem,
    ServiceAppointment,
    TimeSlot,
    Vehicle,
    VehicleCatalog,
} from '../../../../core/models/booking.model';
import { BookingApiService } from '../../../../core/services/booking-api.service';
import { AppBadgeComponent } from '../../atoms/app-badge/app-badge.component';
import { AppButtonComponent } from '../../atoms/app-button/app-button.component';
import { AppIconComponent } from '../../atoms/app-icon/app-icon.component';
import { AppSpinnerComponent } from '../../atoms/app-spinner/app-spinner.component';
import { AlertBannerComponent } from '../../molecules/alert-banner/alert-banner.component';
import { FormFieldComponent } from '../../molecules/form-field/form-field.component';
import { SlotPillComponent } from '../../molecules/slot-pill/slot-pill.component';
import { VehicleCardComponent } from '../../molecules/vehicle-card/vehicle-card.component';

type WizardStep = 1 | 2 | 3 | 4;

const STEPS: Array<{ step: WizardStep; label: string }> = [
    { step: 1, label: 'Agencia' },
    { step: 2, label: 'Vehículo' },
    { step: 3, label: 'Servicio' },
    { step: 4, label: 'Fecha y horario' },
];

@Component({
    selector: 'app-booking-wizard',
    standalone: true,
    imports: [
        FormsModule,
        AppBadgeComponent,
        AppButtonComponent,
        AppIconComponent,
        AppSpinnerComponent,
        AlertBannerComponent,
        FormFieldComponent,
        SlotPillComponent,
        VehicleCardComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="space-y-6">
            <!-- Stepper -->
            <nav
                aria-label="Pasos para agendar cita"
                class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
                <ol
                    class="grid grid-cols-2 gap-3 sm:grid-cols-4"
                >
                    @for (item of steps; track item.step) {
                        <li>
                            <button
                                type="button"
                                [disabled]="!canJumpTo(item.step)"
                                (click)="goToStep(item.step)"
                                class="flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 disabled:cursor-not-allowed"
                                [class]="stepPillClasses(item.step)"
                            >
                                <span
                                    class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                                    [class]="stepNumberClasses(item.step)"
                                >
                                    @if (currentStep() > item.step) {
                                        <app-icon name="check" size="xs" />
                                    } @else {
                                        {{ item.step }}
                                    }
                                </span>
                                <span class="truncate text-xs font-semibold sm:text-sm">
                                    {{ item.label }}
                                </span>
                            </button>
                        </li>
                    }
                </ol>
            </nav>

            @if (errorMessage(); as err) {
                <app-alert-banner
                    variant="error"
                    title="No se pudo completar la operación"
                    [message]="err"
                    [dismissible]="true"
                    (dismissed)="errorMessage.set(null)"
                />
            }

            @if (initialLoading()) {
                <div
                    class="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-12 text-sm text-slate-600"
                >
                    <app-spinner size="md" />
                    <span>Cargando agencias y vehículos de ROADSUN...</span>
                </div>
            } @else {
                <!-- Step 1: Agency -->
                @if (currentStep() === 1) {
                    <section
                        class="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                        <div>
                            <h2 class="text-lg font-semibold text-slate-900">
                                1. Selecciona tu agencia ROADSUN
                            </h2>
                            <p class="mt-1 text-sm text-slate-600">
                                Elige la sucursal donde deseas recibir el
                                servicio.
                            </p>
                        </div>

                        @if (agencies().length === 0) {
                            <app-alert-banner
                                variant="info"
                                message="No hay agencias disponibles en este momento."
                            />
                        } @else {
                            <div class="grid gap-4 md:grid-cols-3">
                                @for (
                                    agency of agencies();
                                    track agency.id
                                ) {
                                    <button
                                        type="button"
                                        (click)="selectAgency(agency)"
                                        class="flex flex-col justify-between rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                                        [class]="
                                            selectedAgency()?.id ===
                                            agency.id
                                                ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-900/10'
                                                : 'border-slate-200 bg-white hover:border-slate-400'
                                        "
                                    >
                                        <div>
                                            <div
                                                class="flex items-start justify-between gap-2"
                                            >
                                                <span
                                                    class="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
                                                >
                                                    <app-icon
                                                        name="building"
                                                        size="md"
                                                    />
                                                </span>
                                                @if (
                                                    selectedAgency()?.id ===
                                                    agency.id
                                                ) {
                                                    <app-badge
                                                        tone="info"
                                                        label="Seleccionada"
                                                        [dot]="false"
                                                    />
                                                }
                                            </div>
                                            <h3
                                                class="mt-3 text-base font-semibold text-slate-900"
                                            >
                                                {{ agency.name }}
                                            </h3>
                                            <p
                                                class="mt-1 text-xs text-slate-600"
                                            >
                                                {{ agency.address }}
                                            </p>
                                        </div>

                                        <div
                                            class="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500"
                                        >
                                            <span>
                                                {{ agency.services.length }}
                                                servicios
                                            </span>
                                            <span>
                                                {{ agency.timezone }}
                                            </span>
                                        </div>
                                    </button>
                                }
                            </div>
                        }

                        <div class="flex justify-end pt-2">
                            <app-button
                                variant="primary"
                                [disabled]="!selectedAgency()"
                                (clicked)="goToStep(2)"
                            >
                                Continuar a vehículo
                            </app-button>
                        </div>
                    </section>
                }

                <!-- Step 2: Vehicle -->
                @if (currentStep() === 2) {
                    <section
                        class="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                        <div
                            class="flex flex-wrap items-center justify-between gap-3"
                        >
                            <div>
                                <h2
                                    class="text-lg font-semibold text-slate-900"
                                >
                                    2. Elige o registra tu vehículo
                                </h2>
                                <p class="mt-1 text-sm text-slate-600">
                                    Selecciona uno de tus vehículos registrados
                                    o agrega uno nuevo con placas o VIN.
                                </p>
                            </div>
                            <app-button
                                variant="secondary"
                                size="sm"
                                [iconLeft]="
                                    showNewVehicleForm() ? 'x' : 'plus'
                                "
                                (clicked)="toggleNewVehicleForm()"
                            >
                                {{
                                    showNewVehicleForm()
                                        ? 'Cancelar registro'
                                        : 'Registrar vehículo'
                                }}
                            </app-button>
                        </div>

                        @if (showNewVehicleForm()) {
                            <form
                                class="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
                                (ngSubmit)="createVehicle()"
                            >
                                <h3
                                    class="text-sm font-semibold text-slate-900"
                                >
                                    Registro rápido de vehículo
                                </h3>

                                @if (vehicleFormError(); as vErr) {
                                    <app-alert-banner
                                        variant="error"
                                        [message]="vErr"
                                    />
                                }

                                <div class="grid gap-4 sm:grid-cols-3">
                                    <app-form-field
                                        label="Marca"
                                        forId="veh-brand"
                                        [required]="true"
                                    >
                                        <select
                                            id="veh-brand"
                                            name="brandId"
                                            [ngModel]="newBrandId()"
                                            (ngModelChange)="
                                                onBrandChange($event)
                                            "
                                            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                                        >
                                            <option value="">
                                                Selecciona marca
                                            </option>
                                            @for (
                                                brand of vehicleCatalog()
                                                    ?.brands ?? [];
                                                track brand.id
                                            ) {
                                                <option [value]="brand.id">
                                                    {{ brand.name }}
                                                </option>
                                            }
                                        </select>
                                    </app-form-field>

                                    <app-form-field
                                        label="Modelo"
                                        forId="veh-model"
                                        [required]="true"
                                    >
                                        <select
                                            id="veh-model"
                                            name="modelId"
                                            [ngModel]="newModelId()"
                                            (ngModelChange)="
                                                newModelId.set($event)
                                            "
                                            [disabled]="!newBrandId()"
                                            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-100"
                                        >
                                            <option value="">
                                                Selecciona modelo
                                            </option>
                                            @for (
                                                model of availableModels();
                                                track model.id
                                            ) {
                                                <option [value]="model.id">
                                                    {{ model.name }}
                                                </option>
                                            }
                                        </select>
                                    </app-form-field>

                                    <app-form-field
                                        label="Año"
                                        forId="veh-year"
                                        [required]="true"
                                    >
                                        <select
                                            id="veh-year"
                                            name="yearId"
                                            [ngModel]="newYearId()"
                                            (ngModelChange)="
                                                newYearId.set($event)
                                            "
                                            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                                        >
                                            <option value="">
                                                Selecciona año
                                            </option>
                                            @for (
                                                year of vehicleCatalog()
                                                    ?.years ?? [];
                                                track year.id
                                            ) {
                                                <option [value]="year.id">
                                                    {{ year.year }}
                                                </option>
                                            }
                                        </select>
                                    </app-form-field>
                                </div>

                                <div class="grid gap-4 sm:grid-cols-2">
                                    <app-form-field
                                        label="Placas"
                                        forId="veh-plate"
                                        hint="Ingresa placas y/o VIN (al menos uno)."
                                    >
                                        <input
                                            id="veh-plate"
                                            name="licensePlate"
                                            type="text"
                                            [ngModel]="newPlate()"
                                            (ngModelChange)="
                                                newPlate.set($event)
                                            "
                                            placeholder="Ej. ABC-123-A"
                                            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm uppercase text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                                        />
                                    </app-form-field>

                                    <app-form-field
                                        label="VIN"
                                        forId="veh-vin"
                                        hint="Número de serie de 17 caracteres."
                                    >
                                        <input
                                            id="veh-vin"
                                            name="vin"
                                            type="text"
                                            maxlength="17"
                                            [ngModel]="newVin()"
                                            (ngModelChange)="newVin.set($event)"
                                            placeholder="Ej. 3N1AB7AP8KY200112"
                                            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                                        />
                                    </app-form-field>
                                </div>

                                <div class="flex justify-end">
                                    <app-button
                                        type="submit"
                                        variant="primary"
                                        size="sm"
                                        iconLeft="check"
                                        [loading]="creatingVehicle()"
                                    >
                                        Guardar vehículo
                                    </app-button>
                                </div>
                            </form>
                        }

                        @if (vehicles().length === 0 && !showNewVehicleForm()) {
                            <app-alert-banner
                                variant="info"
                                message="Aún no tienes vehículos registrados. Usa el botón 'Registrar vehículo' para agregar uno."
                            />
                        } @else {
                            <div class="grid gap-3 sm:grid-cols-2">
                                @for (
                                    vehicle of vehicles();
                                    track vehicle.id
                                ) {
                                    <app-vehicle-card
                                        [vehicle]="vehicle"
                                        [selected]="
                                            selectedVehicle()?.id ===
                                            vehicle.id
                                        "
                                        (selectedChange)="
                                            selectVehicle($event)
                                        "
                                    />
                                }
                            </div>
                        }

                        <div class="flex items-center justify-between pt-2">
                            <app-button
                                variant="secondary"
                                (clicked)="goToStep(1)"
                            >
                                Atrás
                            </app-button>
                            <app-button
                                variant="primary"
                                [disabled]="!selectedVehicle()"
                                (clicked)="goToStep(3)"
                            >
                                Continuar a servicio
                            </app-button>
                        </div>
                    </section>
                }

                <!-- Step 3: Service -->
                @if (currentStep() === 3) {
                    <section
                        class="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                        <div>
                            <h2 class="text-lg font-semibold text-slate-900">
                                3. Selecciona el servicio
                            </h2>
                            <p class="mt-1 text-sm text-slate-600">
                                Servicios disponibles en
                                <strong class="font-medium text-slate-900">{{
                                    selectedAgency()?.name
                                }}</strong>
                            </p>
                        </div>

                        <div class="grid gap-3 sm:grid-cols-2">
                            @for (
                                item of selectedAgency()?.services ?? [];
                                track item.id
                            ) {
                                <button
                                    type="button"
                                    (click)="selectService(item)"
                                    class="flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                                    [class]="
                                        selectedService()?.id === item.id
                                            ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-900/10'
                                            : 'border-slate-200 bg-white hover:border-slate-400'
                                    "
                                >
                                    <div class="flex items-start gap-3">
                                        <span
                                            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
                                        >
                                            <app-icon
                                                name="wrench"
                                                size="sm"
                                            />
                                        </span>
                                        <div>
                                            <p
                                                class="text-sm font-semibold text-slate-900"
                                            >
                                                {{ item.service.name }}
                                            </p>
                                            @if (item.service.description) {
                                                <p
                                                    class="mt-1 text-xs text-slate-600"
                                                >
                                                    {{
                                                        item.service.description
                                                    }}
                                                </p>
                                            }
                                            <p
                                                class="mt-2 inline-flex items-center gap-1 text-xs font-medium text-slate-500"
                                            >
                                                <app-icon
                                                    name="clock"
                                                    size="xs"
                                                />
                                                <span>
                                                    Duración estimada:
                                                    {{ item.durationMinutes }}
                                                    min
                                                </span>
                                            </p>
                                        </div>
                                    </div>

                                    @if (selectedService()?.id === item.id) {
                                        <span
                                            class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white"
                                        >
                                            <app-icon name="check" size="xs" />
                                        </span>
                                    }
                                </button>
                            }
                        </div>

                        <div class="flex items-center justify-between pt-2">
                            <app-button
                                variant="secondary"
                                (clicked)="goToStep(2)"
                            >
                                Atrás
                            </app-button>
                            <app-button
                                variant="primary"
                                [disabled]="!selectedService()"
                                (clicked)="enterSlotStep()"
                            >
                                Elegir fecha y hora
                            </app-button>
                        </div>
                    </section>
                }

                <!-- Step 4: Date, Slot & Confirmation -->
                @if (currentStep() === 4) {
                    <section
                        class="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                        <div
                            class="flex flex-wrap items-end justify-between gap-4"
                        >
                            <div>
                                <h2
                                    class="text-lg font-semibold text-slate-900"
                                >
                                    4. Elige fecha, horario y confirma
                                </h2>
                                <p class="mt-1 text-sm text-slate-600">
                                    Las franjas muestran disponibilidad en
                                    tiempo real según la capacidad de la
                                    agencia.
                                </p>
                            </div>

                            <div class="w-full sm:w-56">
                                <app-form-field
                                    label="Fecha de cita"
                                    forId="booking-date"
                                    [required]="true"
                                >
                                    <input
                                        id="booking-date"
                                        type="date"
                                        [min]="minDate()"
                                        [ngModel]="selectedDate()"
                                        (ngModelChange)="onDateChange($event)"
                                        class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                                    />
                                </app-form-field>
                            </div>
                        </div>

                        @if (loadingSlots()) {
                            <div
                                class="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600"
                            >
                                <app-spinner size="sm" />
                                <span>Consultando franjas disponibles...</span>
                            </div>
                        } @else if (slotsReason(); as reason) {
                            <app-alert-banner
                                variant="warning"
                                [message]="reason"
                            />
                        } @else if (slots().length === 0) {
                            <app-alert-banner
                                variant="info"
                                message="No hay horarios configurados para la fecha seleccionada. Prueba con otro día."
                            />
                        } @else {
                            <div
                                class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4"
                            >
                                @for (slot of slots(); track slot.startAt) {
                                    <app-slot-pill
                                        [slot]="slot"
                                        [timeZone]="
                                            selectedAgency()?.timezone
                                        "
                                        [selected]="
                                            selectedSlot()?.startAt ===
                                            slot.startAt
                                        "
                                        (selectedChange)="selectSlot($event)"
                                    />
                                }
                            </div>
                        }

                        <!-- Booking summary -->
                        <div
                            class="rounded-xl border border-slate-200 bg-slate-50 p-4"
                        >
                            <h3
                                class="text-xs font-semibold uppercase tracking-wide text-slate-500"
                            >
                                Resumen de tu cita ROADSUN
                            </h3>
                            <dl
                                class="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4"
                            >
                                <div>
                                    <dt class="text-xs text-slate-500">
                                        Agencia
                                    </dt>
                                    <dd class="font-medium text-slate-900">
                                        {{ selectedAgency()?.name }}
                                    </dd>
                                </div>
                                <div>
                                    <dt class="text-xs text-slate-500">
                                        Vehículo
                                    </dt>
                                    <dd class="font-medium text-slate-900">
                                        {{ selectedVehicle()?.brand?.name }}
                                        {{ selectedVehicle()?.model?.name }}
                                        ({{ selectedVehicle()?.year?.year }})
                                    </dd>
                                </div>
                                <div>
                                    <dt class="text-xs text-slate-500">
                                        Servicio
                                    </dt>
                                    <dd class="font-medium text-slate-900">
                                        {{
                                            selectedService()?.service?.name
                                        }}
                                        ({{
                                            selectedService()?.durationMinutes
                                        }}
                                        min)
                                    </dd>
                                </div>
                                <div>
                                    <dt class="text-xs text-slate-500">
                                        Horario elegido
                                    </dt>
                                    <dd class="font-medium text-slate-900">
                                        {{ selectedSlotLabel() }}
                                    </dd>
                                </div>
                            </dl>
                        </div>

                        <div class="flex items-center justify-between pt-2">
                            <app-button
                                variant="secondary"
                                [disabled]="submitting()"
                                (clicked)="goToStep(3)"
                            >
                                Atrás
                            </app-button>
                            <app-button
                                variant="primary"
                                iconLeft="check"
                                [disabled]="!selectedSlot()"
                                [loading]="submitting()"
                                (clicked)="confirmBooking()"
                            >
                                Confirmar cita
                            </app-button>
                        </div>
                    </section>
                }
            }
        </div>
    `,
})
export class BookingWizardComponent implements OnInit {
    private readonly api = inject(BookingApiService);

    readonly appointmentCreated = output<ServiceAppointment>();

    protected readonly steps = STEPS;
    protected readonly currentStep = signal<WizardStep>(1);

    protected readonly initialLoading = signal<boolean>(true);
    protected readonly errorMessage = signal<string | null>(null);

    protected readonly agencies = signal<Agency[]>([]);
    protected readonly vehicles = signal<Vehicle[]>([]);
    protected readonly vehicleCatalog = signal<VehicleCatalog | null>(null);

    protected readonly selectedAgency = signal<Agency | null>(null);
    protected readonly selectedVehicle = signal<Vehicle | null>(null);
    protected readonly selectedService = signal<AgencyServiceItem | null>(
        null,
    );

    // Quick vehicle creation state
    protected readonly showNewVehicleForm = signal<boolean>(false);
    protected readonly creatingVehicle = signal<boolean>(false);
    protected readonly vehicleFormError = signal<string | null>(null);
    protected readonly newBrandId = signal<string>('');
    protected readonly newModelId = signal<string>('');
    protected readonly newYearId = signal<string>('');
    protected readonly newPlate = signal<string>('');
    protected readonly newVin = signal<string>('');

    // Slot state
    protected readonly minDate = signal<string>(this.todayIsoDate());
    protected readonly selectedDate = signal<string>(this.todayIsoDate());
    protected readonly loadingSlots = signal<boolean>(false);
    protected readonly slots = signal<TimeSlot[]>([]);
    protected readonly slotsReason = signal<string | null>(null);
    protected readonly selectedSlot = signal<TimeSlot | null>(null);

    protected readonly submitting = signal<boolean>(false);
    private idempotencyKey = this.generateKey();

    protected readonly availableModels = computed(() => {
        const brandId = this.newBrandId();
        const catalog = this.vehicleCatalog();
        if (!brandId || !catalog) return [];
        return catalog.brands.find((b) => b.id === brandId)?.models ?? [];
    });

    protected readonly selectedSlotLabel = computed(() => {
        const slot = this.selectedSlot();
        if (!slot) return 'Sin seleccionar';
        const tz = this.selectedAgency()?.timezone;
        const parsed = new Date(slot.startAt);
        if (Number.isNaN(parsed.getTime())) return slot.startAt;
        return new Intl.DateTimeFormat('es-MX', {
            dateStyle: 'medium',
            timeStyle: 'short',
            ...(tz ? { timeZone: tz } : {}),
        }).format(parsed);
    });

    ngOnInit(): void {
        this.loadInitialData();
    }

    protected canJumpTo(step: WizardStep): boolean {
        if (step === 1) return true;
        if (step === 2) return Boolean(this.selectedAgency());
        if (step === 3) {
            return Boolean(
                this.selectedAgency() && this.selectedVehicle(),
            );
        }
        return Boolean(
            this.selectedAgency() &&
                this.selectedVehicle() &&
                this.selectedService(),
        );
    }

    protected goToStep(step: WizardStep): void {
        if (!this.canJumpTo(step)) return;
        this.currentStep.set(step);
        if (step === 4 && this.slots().length === 0) {
            this.fetchSlots();
        }
    }

    protected stepPillClasses(step: WizardStep): string {
        const active = this.currentStep() === step;
        const completed = this.currentStep() > step;
        if (active) {
            return 'border-slate-900 bg-slate-900 text-white';
        }
        if (completed) {
            return 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:border-emerald-300';
        }
        return 'border-slate-200 bg-slate-50 text-slate-500';
    }

    protected stepNumberClasses(step: WizardStep): string {
        const active = this.currentStep() === step;
        const completed = this.currentStep() > step;
        if (active) return 'bg-white text-slate-900';
        if (completed) return 'bg-emerald-600 text-white';
        return 'bg-slate-200 text-slate-600';
    }

    protected selectAgency(agency: Agency): void {
        if (this.selectedAgency()?.id !== agency.id) {
            this.selectedService.set(null);
            this.selectedSlot.set(null);
            this.slots.set([]);
            this.idempotencyKey = this.generateKey();
        }
        this.selectedAgency.set(agency);
    }

    protected selectVehicle(vehicle: Vehicle): void {
        this.selectedVehicle.set(vehicle);
        this.idempotencyKey = this.generateKey();
    }

    protected selectService(service: AgencyServiceItem): void {
        if (this.selectedService()?.id !== service.id) {
            this.selectedSlot.set(null);
            this.slots.set([]);
            this.idempotencyKey = this.generateKey();
        }
        this.selectedService.set(service);
    }

    protected enterSlotStep(): void {
        if (!this.selectedService()) return;
        this.currentStep.set(4);
        this.fetchSlots();
    }

    protected onDateChange(date: string): void {
        this.selectedDate.set(date);
        this.selectedSlot.set(null);
        this.idempotencyKey = this.generateKey();
        this.fetchSlots();
    }

    protected selectSlot(slot: TimeSlot): void {
        this.selectedSlot.set(slot);
        this.idempotencyKey = this.generateKey();
    }

    protected toggleNewVehicleForm(): void {
        this.vehicleFormError.set(null);
        this.showNewVehicleForm.update((v) => !v);
    }

    protected onBrandChange(brandId: string): void {
        this.newBrandId.set(brandId);
        this.newModelId.set('');
    }

    protected createVehicle(): void {
        this.vehicleFormError.set(null);
        const brandId = this.newBrandId();
        const modelId = this.newModelId();
        const yearId = this.newYearId();
        const licensePlate = this.newPlate().trim().toUpperCase();
        const vin = this.newVin().trim().toUpperCase();

        if (!brandId || !modelId || !yearId) {
            this.vehicleFormError.set(
                'Selecciona marca, modelo y año del vehículo.',
            );
            return;
        }
        if (!licensePlate && !vin) {
            this.vehicleFormError.set(
                'Ingresa al menos las placas o el VIN del vehículo.',
            );
            return;
        }

        this.creatingVehicle.set(true);
        this.api
            .createVehicle({
                brandId,
                modelId,
                yearId,
                ...(licensePlate ? { licensePlate } : {}),
                ...(vin ? { vin } : {}),
            })
            .subscribe({
                next: (created) => {
                    this.vehicles.update((list) => [created, ...list]);
                    this.selectedVehicle.set(created);
                    this.showNewVehicleForm.set(false);
                    this.newBrandId.set('');
                    this.newModelId.set('');
                    this.newYearId.set('');
                    this.newPlate.set('');
                    this.newVin.set('');
                    this.creatingVehicle.set(false);
                },
                error: (err: unknown) => {
                    this.creatingVehicle.set(false);
                    this.vehicleFormError.set(this.extractError(err));
                },
            });
    }

    protected confirmBooking(): void {
        const agency = this.selectedAgency();
        const vehicle = this.selectedVehicle();
        const service = this.selectedService();
        const slot = this.selectedSlot();
        if (!agency || !vehicle || !service || !slot) return;

        this.errorMessage.set(null);
        this.submitting.set(true);

        this.api
            .createAppointment({
                agencyId: agency.id,
                vehicleId: vehicle.id,
                agencyServiceId: service.id,
                startAt: slot.startAt,
                idempotencyKey: this.idempotencyKey,
            })
            .subscribe({
                next: (created) => {
                    this.submitting.set(false);
                    this.idempotencyKey = this.generateKey();
                    this.appointmentCreated.emit(created);
                },
                error: (err: unknown) => {
                    this.submitting.set(false);
                    this.errorMessage.set(this.extractError(err));
                    if (
                        err instanceof HttpErrorResponse &&
                        err.status === 409
                    ) {
                        this.selectedSlot.set(null);
                        this.idempotencyKey = this.generateKey();
                        this.fetchSlots();
                    }
                },
            });
    }

    private loadInitialData(): void {
        this.initialLoading.set(true);
        let pending = 3;
        const done = () => {
            pending -= 1;
            if (pending <= 0) {
                this.initialLoading.set(false);
            }
        };

        this.api.getAgencies().subscribe({
            next: (list) => {
                this.agencies.set(list);
                done();
            },
            error: (err: unknown) => {
                this.errorMessage.set(this.extractError(err));
                done();
            },
        });

        this.api.getMyVehicles().subscribe({
            next: (list) => {
                this.vehicles.set(list);
                if (list.length > 0) {
                    this.selectedVehicle.set(list[0]);
                }
                done();
            },
            error: (err: unknown) => {
                this.errorMessage.set(this.extractError(err));
                done();
            },
        });

        this.api.getVehicleCatalog().subscribe({
            next: (catalog) => {
                this.vehicleCatalog.set(catalog);
                done();
            },
            error: () => {
                done();
            },
        });
    }

    private fetchSlots(): void {
        const agency = this.selectedAgency();
        const service = this.selectedService();
        const date = this.selectedDate();
        if (!agency || !service || !date) return;

        this.loadingSlots.set(true);
        this.slotsReason.set(null);

        this.api
            .getAvailableSlots(agency.id, date, service.id)
            .subscribe({
                next: (res) => {
                    this.slots.set(res.slots);
                    this.slotsReason.set(res.reason ?? null);
                    this.loadingSlots.set(false);
                },
                error: (err: unknown) => {
                    this.slots.set([]);
                    this.loadingSlots.set(false);
                    this.errorMessage.set(this.extractError(err));
                },
            });
    }

    private todayIsoDate(): string {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    private generateKey(): string {
        if (
            typeof crypto !== 'undefined' &&
            typeof crypto.randomUUID === 'function'
        ) {
            return crypto.randomUUID();
        }
        return `roadsun-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }

    private extractError(err: unknown): string {
        if (err instanceof HttpErrorResponse) {
            const payload = err.error as
                | { message?: string | string[] }
                | undefined;
            if (Array.isArray(payload?.message)) {
                return payload.message.join(', ');
            }
            if (typeof payload?.message === 'string') {
                return payload.message;
            }
            return err.message || 'Error de comunicación con el servidor.';
        }
        return 'Ocurrió un error inesperado.';
    }
}
