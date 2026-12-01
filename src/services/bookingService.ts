import type { Appointment, Doctor, DoctorAppointment, Slot, Specialty } from '@/types/booking';

type ApiEnvelope<T> = { data: T };
type ApiErrorBody = { error?: { message?: string } };

export class BookingServiceError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'BookingServiceError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      credentials: 'same-origin',
      headers: { Accept: 'application/json', ...init?.headers },
    });
  } catch {
    throw new BookingServiceError(
      'We could not reach the appointment service. Please try again.',
      0,
    );
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload !== null && 'error' in payload
        ? (payload as ApiErrorBody).error?.message
        : undefined;
    throw new BookingServiceError(
      message ?? 'The appointment service could not complete your request.',
      response.status,
    );
  }

  if (typeof payload !== 'object' || payload === null || !('data' in payload)) {
    throw new BookingServiceError('The appointment service returned an unexpected response.', 502);
  }
  return (payload as ApiEnvelope<T>).data;
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0] ?? '')
    .join('')
    .toLocaleUpperCase();
}

const accents: Doctor['accent'][] = ['mint', 'lavender', 'peach', 'blue'];

export async function listSpecialties(): Promise<Specialty[]> {
  const result = await request<{ specializations: Omit<Specialty, 'icon'>[] }>(
    '/api/specializations',
  );
  return result.specializations.map((specialty) => ({ ...specialty, icon: '✚' }));
}

export async function listDoctors(specialtyId: string): Promise<Doctor[]> {
  const query = new URLSearchParams({ specializationId: specialtyId });
  const result = await request<{ doctors: ApiDoctor[] }>(`/api/doctors?${query}`);
  return result.doctors.map((doctor, index) => ({
    id: doctor.id,
    name: doctor.name,
    specialtyId: doctor.specialization.id,
    title: doctor.specialization.name,
    experienceYears: doctor.experienceYears,
    consultationFee: Number(doctor.consultationFee),
    initials: initials(doctor.name),
    accent: accents[index % accents.length],
  }));
}

type ApiDoctor = {
  id: string;
  name: string;
  bio: string | null;
  experienceYears: number;
  consultationFee: number;
  isActive: boolean;
  specialization: { id: string; name: string };
};

export async function loadTimeSlots(date: string, doctorId: string): Promise<Slot[]> {
  const query = new URLSearchParams({ date });
  const result = await request<{ slots: Omit<Slot, 'time'>[] }>(
    `/api/doctors/${encodeURIComponent(doctorId)}/availability?${query}`,
  );
  return result.slots.map((slot) => ({
    ...slot,
    time: new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Riyadh',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(new Date(slot.startAt)),
  }));
}

export async function listAppointments(): Promise<Appointment[]> {
  const result = await request<{ appointments: Appointment[] }>('/api/appointments/my');
  return result.appointments;
}

export async function listDoctorAppointments(): Promise<DoctorAppointment[]> {
  const result = await request<{ appointments: DoctorAppointment[] }>('/api/doctor/appointments');
  return result.appointments;
}

export async function createAppointment(input: {
  doctorId: string;
  date: string;
  time: string;
}): Promise<void> {
  // The clinic operates in Asia/Riyadh (UTC+03:00). The backend accepts the
  // chosen slot as an ISO instant and derives the patient from the session.
  const startAt = new Date(`${input.date}T${input.time}:00+03:00`).toISOString();
  await request<{ appointment: unknown }>('/api/appointments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ doctorId: input.doctorId, startAt }),
  });
}

export async function cancelAppointment(id: string): Promise<void> {
  await request<{ appointment: unknown }>(`/api/appointments/${encodeURIComponent(id)}/cancel`, {
    method: 'PATCH',
  });
}
