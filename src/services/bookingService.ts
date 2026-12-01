import type { Appointment, Doctor, Specialty } from '@/types/booking';

/** Demo fixtures are intentionally isolated here until the API contract is finalized. */
export const demoSpecialties: Specialty[] = [
  { id: 'cardiology', name: 'Cardiology', description: 'Heart and circulation care', icon: '♡' },
  { id: 'dermatology', name: 'Dermatology', description: 'Skin, hair and nail health', icon: '✳' },
  { id: 'neurology', name: 'Neurology', description: 'Brain and nervous system', icon: '⌁' },
  { id: 'pediatrics', name: 'Pediatrics', description: 'Care for children and teens', icon: '☼' },
  { id: 'dentistry', name: 'Dentistry', description: 'Oral and dental health', icon: '⌂' },
  { id: 'ophthalmology', name: 'Ophthalmology', description: 'Vision and eye care', icon: '◉' },
];

export const demoDoctors: Doctor[] = [
  {
    id: 'maya-chen',
    name: 'Maya Chen',
    specialtyId: 'cardiology',
    title: 'Cardiologist',
    experienceYears: 12,
    consultationFee: 85,
    initials: 'MC',
    accent: 'mint',
  },
  {
    id: 'james-wilson',
    name: 'James Wilson',
    specialtyId: 'cardiology',
    title: 'Heart specialist',
    experienceYears: 9,
    consultationFee: 75,
    initials: 'JW',
    accent: 'lavender',
  },
  {
    id: 'sofia-ali',
    name: 'Sofia Ali',
    specialtyId: 'dermatology',
    title: 'Dermatologist',
    experienceYears: 8,
    consultationFee: 70,
    initials: 'SA',
    accent: 'peach',
  },
  {
    id: 'elena-rossi',
    name: 'Elena Rossi',
    specialtyId: 'dermatology',
    title: 'Skin specialist',
    experienceYears: 11,
    consultationFee: 80,
    initials: 'ER',
    accent: 'blue',
  },
  {
    id: 'noah-bennett',
    name: 'Noah Bennett',
    specialtyId: 'neurology',
    title: 'Neurologist',
    experienceYears: 14,
    consultationFee: 95,
    initials: 'NB',
    accent: 'lavender',
  },
  {
    id: 'amira-hassan',
    name: 'Amira Hassan',
    specialtyId: 'pediatrics',
    title: 'Pediatrician',
    experienceYears: 10,
    consultationFee: 65,
    initials: 'AH',
    accent: 'mint',
  },
  {
    id: 'lucas-martin',
    name: 'Lucas Martin',
    specialtyId: 'dentistry',
    title: 'Dentist',
    experienceYears: 7,
    consultationFee: 60,
    initials: 'LM',
    accent: 'blue',
  },
  {
    id: 'nina-patel',
    name: 'Nina Patel',
    specialtyId: 'ophthalmology',
    title: 'Eye specialist',
    experienceYears: 13,
    consultationFee: 90,
    initials: 'NP',
    accent: 'peach',
  },
];

const STORAGE_KEY = 'cura.demo.appointments';
const CHANGE_EVENT = 'cura:appointments-changed';
const unavailableTimes = new Set(['09:40', '11:20', '14:40', '16:00']);
const SLOT_DURATION_MINUTES = 20;

export class BookingServiceError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'BookingServiceError';
  }
}

function notifyAppointmentsChanged(): void {
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeToAppointments(callback: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

export function getAppointmentSnapshot(): string {
  return window.localStorage.getItem(STORAGE_KEY) ?? '[]';
}

export function parseAppointmentSnapshot(snapshot: string): Appointment[] {
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isAppointment);
  } catch {
    return [];
  }
}

function isAppointment(value: unknown): value is Appointment {
  if (typeof value !== 'object' || value === null) return false;
  const appointment = value as Record<string, unknown>;
  return (
    typeof appointment.id === 'string' &&
    typeof appointment.doctorId === 'string' &&
    typeof appointment.specialtyId === 'string' &&
    typeof appointment.startAt === 'string' &&
    typeof appointment.endAt === 'string' &&
    (appointment.status === 'BOOKED' ||
      appointment.status === 'COMPLETED' ||
      appointment.status === 'CANCELLED')
  );
}

export function getDoctor(id: string): Doctor | undefined {
  return demoDoctors.find((doctor) => doctor.id === id);
}

export function getSpecialty(id: string): Specialty | undefined {
  return demoSpecialties.find((specialty) => specialty.id === id);
}

export function getAvailableTimes(date: string, doctorId: string): string[] {
  return getDemoTimeSlots(date, doctorId)
    .filter((slot) => slot.available)
    .map((slot) => slot.time);
}

export function getDemoTimeSlots(
  date: string,
  doctorId: string,
): { time: string; available: boolean }[] {
  if (!demoDoctors.some((doctor) => doctor.id === doctorId)) return [];
  const now = new Date();
  const requested = new Date(`${date}T00:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (Number.isNaN(requested.getTime()) || requested < today) return [];

  const appointments = parseAppointmentSnapshot(getAppointmentSnapshot());
  const times: { time: string; available: boolean }[] = [];
  for (let minuteOfDay = 9 * 60; minuteOfDay < 17 * 60; minuteOfDay += SLOT_DURATION_MINUTES) {
    if (minuteOfDay >= 13 * 60 && minuteOfDay < 14 * 60) continue;
    const hour = Math.floor(minuteOfDay / 60);
    const minute = minuteOfDay % 60;
    const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    const start = new Date(`${date}T${time}:00`);
    const end = new Date(start.getTime() + SLOT_DURATION_MINUTES * 60_000);
    if (start <= now) continue;
    const occupied = appointments.some((appointment) => {
      if (appointment.status !== 'BOOKED') return false;
      const existingStart = new Date(appointment.startAt).getTime();
      const existingEnd = new Date(appointment.endAt).getTime();
      return start.getTime() < existingEnd && end.getTime() > existingStart;
    });
    times.push({ time, available: !unavailableTimes.has(time) && !occupied });
  }
  return times;
}

export async function loadDemoTimeSlots(
  date: string,
  doctorId: string,
): Promise<{ time: string; available: boolean }[]> {
  await Promise.resolve();
  return getDemoTimeSlots(date, doctorId);
}

export async function listAppointments(): Promise<Appointment[]> {
  await Promise.resolve();
  return parseAppointmentSnapshot(getAppointmentSnapshot());
}

export async function createAppointment(input: {
  doctorId: string;
  specialtyId: string;
  date: string;
  time: string;
}): Promise<Appointment> {
  await Promise.resolve();
  const start = new Date(`${input.date}T${input.time}:00`);
  if (Number.isNaN(start.getTime()) || start <= new Date()) {
    throw new BookingServiceError('Please choose a valid available appointment time.', 400);
  }
  if (
    !demoDoctors.some(
      (doctor) => doctor.id === input.doctorId && doctor.specialtyId === input.specialtyId,
    )
  ) {
    throw new BookingServiceError('Please choose a doctor for the selected specialty.', 400);
  }
  const matchingSlot = getDemoTimeSlots(input.date, input.doctorId).find(
    (slot) => slot.time === input.time,
  );
  if (!matchingSlot) {
    throw new BookingServiceError('Please choose a time within the sample clinic schedule.', 400);
  }
  if (!matchingSlot.available) {
    throw new BookingServiceError(
      'This appointment is no longer available. Please choose another time.',
      409,
    );
  }
  const appointments = parseAppointmentSnapshot(getAppointmentSnapshot());
  const end = new Date(start.getTime() + SLOT_DURATION_MINUTES * 60_000);
  const hasOverlap = appointments.some(
    (appointment) =>
      appointment.status === 'BOOKED' &&
      start.getTime() < new Date(appointment.endAt).getTime() &&
      end.getTime() > new Date(appointment.startAt).getTime(),
  );
  if (hasOverlap) {
    throw new BookingServiceError(
      'This appointment is no longer available. Please choose another time.',
      409,
    );
  }
  const appointment: Appointment = {
    id: `demo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    doctorId: input.doctorId,
    specialtyId: input.specialtyId,
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    status: 'BOOKED',
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...appointments, appointment]));
  notifyAppointmentsChanged();
  return appointment;
}

export async function cancelAppointment(id: string): Promise<void> {
  await Promise.resolve();
  const appointments = parseAppointmentSnapshot(getAppointmentSnapshot());
  const appointment = appointments.find((item) => item.id === id);
  if (!appointment || appointment.status !== 'BOOKED') {
    throw new BookingServiceError('This appointment can no longer be cancelled.', 409);
  }
  if (new Date(appointment.startAt).getTime() - Date.now() < 12 * 60 * 60 * 1000) {
    throw new BookingServiceError(
      'Appointments can only be cancelled at least 12 hours in advance.',
      400,
    );
  }
  const updated = appointments.map((item) =>
    item.id === id ? { ...item, status: 'CANCELLED' as const } : item,
  );
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  notifyAppointmentsChanged();
}
