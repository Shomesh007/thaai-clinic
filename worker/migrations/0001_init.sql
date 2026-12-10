-- Thaai Clinic appointments backend (Cloudflare D1 / SQLite).
-- Ported from supabase/migrations. RLS is replaced by checks in the Worker;
-- appointment_slot_locks and admin_profiles are no longer needed.

CREATE TABLE availability_slots (
  id TEXT PRIMARY KEY,
  slot_date TEXT NOT NULL,            -- YYYY-MM-DD (clinic local date)
  start_time TEXT NOT NULL,           -- HH:MM
  end_time TEXT NOT NULL,             -- HH:MM
  is_available INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (end_time > start_time),
  UNIQUE (slot_date, start_time)
);

CREATE TABLE appointments (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  slot_id TEXT REFERENCES availability_slots(id) ON DELETE SET NULL,
  patient_name TEXT NOT NULL CHECK (length(trim(patient_name)) BETWEEN 2 AND 120),
  patient_phone TEXT NOT NULL CHECK (length(trim(patient_phone)) BETWEEN 7 AND 30),
  appointment_date TEXT NOT NULL,
  appointment_time TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 2 AND 500),
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'completed', 'cancelled')),
  booking_source TEXT NOT NULL DEFAULT 'online' CHECK (booking_source IN ('online', 'offline')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- One active booking per slot (same guard as the Postgres partial unique index).
CREATE UNIQUE INDEX appointments_one_active_per_slot
  ON appointments (slot_id) WHERE slot_id IS NOT NULL AND status = 'upcoming';

CREATE INDEX appointments_by_time ON appointments (appointment_date, appointment_time);
CREATE INDEX slots_by_time ON availability_slots (slot_date, start_time);

CREATE TRIGGER appointments_set_updated_at
AFTER UPDATE ON appointments
FOR EACH ROW WHEN NEW.updated_at = OLD.updated_at
BEGIN
  UPDATE appointments SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = NEW.id;
END;
