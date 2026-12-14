import type { Appointment } from '../types';
import { api } from './api';

export interface AvailabilitySlot {
  id: string;
  slot_date: string;
  start_time: string;
  end_time: string;
  is_available: boolean;
}

export interface AdminAppointment {
  id: string;
  reference_code: string;
  slot_id: string | null;
  patient_name: string;
  patient_phone: string;
  appointment_date: string;
  appointment_time: string;
  reason: string;
  status: Appointment['status'];
  booking_source: 'online' | 'offline';
  created_at: string;
}

const CLINIC_LOCATION = 'Thaai Clinic, 385, Bharathiyar Road, Kovil Pathu, Karaikal';

export function dateToKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateLabel(dateKey: string): { day: string; date: string; month: string; full: string; raw: string } {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const dayName = date.toLocaleDateString('en-IN', { weekday: 'short' });
  const monthName = date.toLocaleDateString('en-IN', { month: 'short' });
  const full = date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
  return { day: dayName, date: String(day), month: monthName, full, raw: dateKey };
}

export function formatTimeLabel(time: string): string {
  const [hours, minutes] = time.slice(0, 5).split(':').map(Number);
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour = hours % 12 || 12;
  return `${String(hour).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

export async function getAvailableSlots(from: string, to: string): Promise<AvailabilitySlot[]> {
  return api<AvailabilitySlot[]>(`/slots?from=${from}&to=${to}`);
}

export async function createAppointment(input: {
  slotId: string;
  patientName: string;
  patientPhone: string;
  date: string;
  time: string;
  reason: string;
  turnstileToken?: string;
}): Promise<Appointment> {
  // The server takes date and time from the slot itself, so they can't be spoofed.
  const row = await api<AdminAppointment>('/appointments', {
    method: 'POST',
    body: {
      slotId: input.slotId,
      patientName: input.patientName,
      patientPhone: input.patientPhone,
      reason: input.reason,
      turnstileToken: input.turnstileToken,
    },
  });

  const dateLabel = formatDateLabel(row.appointment_date);
  return {
    id: row.reference_code,
    doctorName: 'Dr. Sakthimaindan Karthigeyan',
    doctorSpecialty: 'General Physician',
    date: dateLabel.full,
    rawDate: row.appointment_date,
    time: formatTimeLabel(row.appointment_time),
    reason: row.reason,
    location: CLINIC_LOCATION,
    status: 'upcoming',
    patientName: row.patient_name,
    patientPhone: row.patient_phone,
    createdAt: row.created_at,
  };
}

/**
 * Cancels the patient's own booking on the server, freeing the slot.
 * `phone` must be the number as the server returned it at booking time.
 */
export async function cancelAppointment(reference: string, phone: string): Promise<void> {
  await api('/appointments/cancel', { method: 'POST', body: { reference, phone } });
}

/** Returns the admin display name if a valid session cookie exists, else null. */
export async function getAdminSession(): Promise<string | null> {
  try {
    const me = await api<{ displayName: string }>('/admin/me');
    return me.displayName || 'Doctor';
  } catch {
    return null;
  }
}

export async function signInAdmin(username: string, password: string): Promise<string> {
  const res = await api<{ displayName: string }>('/admin/login', {
    method: 'POST',
    body: { username: username.trim(), password },
  });
  return res.displayName || 'Doctor';
}

export async function signOutAdmin(): Promise<void> {
  await api('/admin/logout', { method: 'POST' });
}

export async function getAdminSlots(): Promise<AvailabilitySlot[]> {
  return api<AvailabilitySlot[]>('/admin/slots');
}

export async function addAdminSlot(input: { date: string; startTime: string; endTime: string }): Promise<void> {
  await api('/admin/slots', { method: 'POST', body: input });
}

export async function setAdminSlotAvailability(id: string, isAvailable: boolean): Promise<void> {
  await api(`/admin/slots/${encodeURIComponent(id)}`, { method: 'PATCH', body: { is_available: isAvailable } });
}

export async function removeAdminSlot(id: string): Promise<void> {
  await setAdminSlotAvailability(id, false);
}

/** Closes a day for online booking. Returns the bookings already made for it. */
export async function closeAdminDate(date: string): Promise<AdminAppointment[]> {
  const res = await api<{ affected?: AdminAppointment[] }>('/admin/close-date', { method: 'POST', body: { date } });
  return res.affected ?? [];
}

export async function getAdminAppointments(): Promise<AdminAppointment[]> {
  return api<AdminAppointment[]>('/admin/appointments');
}

export async function updateAdminAppointmentStatus(id: string, status: Appointment['status']): Promise<void> {
  await api(`/admin/appointments/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status } });
}

export async function createAdminAppointment(input: {
  slotId: string;
  patientName: string;
  patientPhone: string;
  date: string;
  time: string;
  reason: string;
}): Promise<void> {
  await api('/admin/appointments', {
    method: 'POST',
    body: { slotId: input.slotId, patientName: input.patientName, patientPhone: input.patientPhone, reason: input.reason },
  });
}
