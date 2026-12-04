export type AppointmentStatus =
    | 'PENDING'
    | 'APPROVED'
    | 'RESCHEDULED'
    | 'CANCELLED'
    | 'COMPLETED'
    | 'REJECTED';

export interface AgencySchedule {
    id: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
}

export interface AgencyServiceItem {
    id: string;
    durationMinutes: number;
    slotIntervalMinutes: number;
    service: {
        id: string;
        name: string;
        description: string | null;
    };
}

export interface Agency {
    id: string;
    name: string;
    address: string;
    timezone: string;
    schedules: AgencySchedule[];
    services: AgencyServiceItem[];
}

export interface TimeSlot {
    startAt: string;
    endAt: string;
    available: boolean;
}

export interface AvailableSlotsResponse {
    agencyId: string;
    date: string;
    serviceName: string;
    durationMinutes: number;
    slots: TimeSlot[];
    reason?: string;
}

export interface Vehicle {
    id: string;
    vin: string | null;
    licensePlate: string | null;
    brand: { id: string; name: string };
    model: { id: string; name: string };
    year: { id: string; year: number };
}

export interface VehicleCatalog {
    brands: Array<{
        id: string;
        name: string;
        models: Array<{ id: string; name: string }>;
    }>;
    years: Array<{ id: string; year: number }>;
}

export interface CreateVehicleRequest {
    brandId: string;
    modelId: string;
    yearId: string;
    vin?: string;
    licensePlate?: string;
}

export interface AppointmentHistoryEntry {
    id: string;
    actorNameSnapshot: string;
    action:
        | 'CREATED'
        | 'APPROVED'
        | 'RESCHEDULED'
        | 'CANCELLED'
        | 'REJECTED'
        | 'COMPLETED';
    previousValues: Record<string, unknown> | null;
    newValues: Record<string, unknown> | null;
    createdAt: string;
}

export interface NotificationEntry {
    id: string;
    channel: string;
    status: 'PENDING' | 'SENT' | 'FAILED';
    subject: string | null;
    message: string;
    attempts: number;
    sentAt: string | null;
}

export interface WorkshopRequestEntry {
    id: string;
    status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
    attempts: number;
    processedAt: string | null;
    lastError: string | null;
    responsePayload: Record<string, unknown> | null;
}

export interface ServiceAppointment {
    id: string;
    agencyId: string;
    customerId: string;
    vehicleId: string;
    agencyServiceId: string;
    status: AppointmentStatus;
    startAt: string;
    endAt: string;
    durationMinutes: number;
    serviceNameSnapshot: string;
    createdAt: string;
    agency?: { id: string; name: string; address?: string };
    customer?: {
        id: string;
        name: string;
        email: string;
        phone: string;
    };
    vehicle?: {
        id: string;
        vin: string | null;
        licensePlate: string | null;
        brand: { name: string };
        model: { name: string };
        year: { year: number };
    };
    history?: AppointmentHistoryEntry[];
    notifications?: NotificationEntry[];
    workshopRequests?: WorkshopRequestEntry[];
}

export interface CreateAppointmentRequest {
    agencyId: string;
    vehicleId: string;
    agencyServiceId: string;
    startAt: string;
    idempotencyKey: string;
}
