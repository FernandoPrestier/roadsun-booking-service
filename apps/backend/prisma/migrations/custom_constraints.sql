-- Agency schedules
ALTER TABLE "agency_schedules"
ADD CONSTRAINT "agency_schedules_valid_day"
CHECK ("dayOfWeek" BETWEEN 0 AND 6);

ALTER TABLE "agency_schedules"
ADD CONSTRAINT "agency_schedules_valid_time"
CHECK ("startTime" < "endTime");

-- Agency schedule exceptions
ALTER TABLE "agency_schedule_exceptions"
ADD CONSTRAINT "agency_schedule_exceptions_valid_time"
CHECK (
    (
        "isClosed" = TRUE
        AND "startTime" IS NULL
        AND "endTime" IS NULL
    )
    OR
    (
        "isClosed" = FALSE
        AND "startTime" IS NOT NULL
        AND "endTime" IS NOT NULL
        AND "startTime" < "endTime"
    )
);

-- Agency services
ALTER TABLE "agency_services"
ADD CONSTRAINT "agency_services_valid_duration"
CHECK (
    "durationMinutes" > 0
    AND "slotIntervalMinutes" > 0
);

-- Appointments
ALTER TABLE "service_appointments"
ADD CONSTRAINT "appointments_valid_interval"
CHECK ("startAt" < "endAt");

ALTER TABLE "service_appointments"
ADD CONSTRAINT "appointments_valid_duration"
CHECK ("durationMinutes" > 0);

-- Appointment history
ALTER TABLE "appointment_history"
ADD CONSTRAINT "history_valid_actor"
CHECK (
    NOT (
        "actorUserId" IS NOT NULL
        AND "actorCustomerId" IS NOT NULL
    )
);

-- Notifications
ALTER TABLE "notifications"
ADD CONSTRAINT "notifications_valid_attempts"
CHECK ("attempts" >= 0);

-- Workshop requests
ALTER TABLE "workshop_requests"
ADD CONSTRAINT "workshop_requests_valid_attempts"
CHECK ("attempts" >= 0);

-- Required extension for GiST UUID equality
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Prevent overlapping approved appointments per agency
ALTER TABLE "service_appointments"
ADD CONSTRAINT "service_appointments_no_approved_overlap"
EXCLUDE USING GIST (
    "agencyId" WITH =,
    tstzrange("startAt", "endAt", '[)') WITH &&
)
WHERE ("status" = 'APPROVED');

-- Prevent appointment history modifications and deletions
CREATE OR REPLACE FUNCTION prevent_appointment_history_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Appointment history records are immutable';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER appointment_history_immutable
BEFORE UPDATE OR DELETE
ON "appointment_history"
FOR EACH ROW
EXECUTE FUNCTION prevent_appointment_history_mutation();