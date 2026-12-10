-- Run this in the Supabase SQL editor of the Thaai Clinic project
-- (Dashboard → SQL Editor → New query → paste → Run).
-- It returns one column, `stmt`. Copy every row into worker/migrations/seed.sql
-- (one statement per line), then load it into D1:
--   npx wrangler d1 execute thaai-clinic --remote --file=worker/migrations/seed.sql
-- seed.sql contains patient data: do NOT commit it (it is git-ignored).

with q as (
  select 1 as ord, slot_date::text || start_time::text as k,
    format(
      'INSERT OR IGNORE INTO availability_slots (id, slot_date, start_time, end_time, is_available, created_at) VALUES (%L, %L, %L, %L, %s, %L);',
      id, slot_date, to_char(start_time, 'HH24:MI'), to_char(end_time, 'HH24:MI'),
      case when is_available then 1 else 0 end,
      to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
    ) as stmt
  from public.availability_slots
  union all
  select 2, appointment_date::text || appointment_time::text,
    format(
      'INSERT OR IGNORE INTO appointments (id, reference_code, slot_id, patient_name, patient_phone, appointment_date, appointment_time, reason, status, booking_source, created_at, updated_at) VALUES (%L, %L, %L, %L, %L, %L, %L, %L, %L, %L, %L, %L);',
      id, reference_code, slot_id, patient_name, patient_phone, appointment_date,
      to_char(appointment_time, 'HH24:MI'), reason, status, booking_source,
      to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
      to_char(updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
    )
  from public.appointments
)
select stmt from q order by ord, k;
