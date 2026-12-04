import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../config/api.config';
import type {
    Agency,
    AvailableSlotsResponse,
    CreateAppointmentRequest,
    CreateVehicleRequest,
    ServiceAppointment,
    Vehicle,
    VehicleCatalog,
} from '../models/booking.model';

@Injectable({ providedIn: 'root' })
export class BookingApiService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = environment.apiUrl;

    getAgencies() {
        return this.http.get<Agency[]>(`${this.baseUrl}/agencies`);
    }

    getAvailableSlots(
        agencyId: string,
        date: string,
        agencyServiceId: string,
    ) {
        const params = new HttpParams()
            .set('date', date)
            .set('agencyServiceId', agencyServiceId);

        return this.http.get<AvailableSlotsResponse>(
            `${this.baseUrl}/agencies/${agencyId}/slots`,
            { params },
        );
    }

    getVehicleCatalog() {
        return this.http.get<VehicleCatalog>(
            `${this.baseUrl}/vehicles/catalog`,
        );
    }

    getMyVehicles() {
        return this.http.get<Vehicle[]>(
            `${this.baseUrl}/vehicles/mine`,
        );
    }

    createVehicle(payload: CreateVehicleRequest) {
        return this.http.post<Vehicle>(
            `${this.baseUrl}/vehicles`,
            payload,
        );
    }

    createAppointment(payload: CreateAppointmentRequest) {
        return this.http.post<ServiceAppointment>(
            `${this.baseUrl}/appointments`,
            payload,
        );
    }

    getAppointments() {
        return this.http.get<ServiceAppointment[]>(
            `${this.baseUrl}/appointments`,
        );
    }

    getAppointmentById(id: string) {
        return this.http.get<ServiceAppointment>(
            `${this.baseUrl}/appointments/${id}`,
        );
    }

    approveAppointment(id: string) {
        return this.http.patch<ServiceAppointment>(
            `${this.baseUrl}/appointments/${id}/approve`,
            {},
        );
    }

    rescheduleAppointment(
        id: string,
        newStartAt: string,
        reason?: string,
    ) {
        return this.http.patch<ServiceAppointment>(
            `${this.baseUrl}/appointments/${id}/reschedule`,
            { newStartAt, reason },
        );
    }

    cancelAppointment(id: string, reason?: string) {
        return this.http.patch<ServiceAppointment>(
            `${this.baseUrl}/appointments/${id}/cancel`,
            { reason },
        );
    }

    triggerWorkerNow() {
        return this.http.post<{ ok: boolean }>(
            `${this.baseUrl}/appointments/worker/process-now`,
            {},
        );
    }
}
