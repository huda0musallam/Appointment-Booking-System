// Zod schemas for every request body, route id, and query parameter.
// Messages are written for end users: the frontend may show them next to form fields.

import { z } from 'zod';
import { SLOT_DURATION_MINUTES, isValidClinicDate } from './clinic.ts';

const email = z
  .string({ error: 'Email is required.' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Enter a valid email address.' }).max(254, 'Email is too long.'));

const password = z
  .string({ error: 'Password is required.' })
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password is too long.');

const personName = z
  .string({ error: 'Name is required.' })
  .trim()
  .min(2, 'Name must be at least 2 characters.')
  .max(100, 'Name is too long.');

const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9][0-9\s-]{6,18}$/, 'Enter a valid phone number.');

export const idSchema = z.uuid({ error: 'Invalid id.' });

export const dateSchema = z
  .string({ error: 'Date is required.' })
  .refine(isValidClinicDate, 'Date must be a real date in the form YYYY-MM-DD.');

export const registerSchema = z.object({
  name: personName,
  email,
  password,
  phone: phone.optional(),
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Password is required.' }).min(1, 'Password is required.').max(128),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: z
    .string({ error: 'Reset token is required.' })
    .min(1, 'Reset token is required.')
    .max(1000),
  password,
});

// The patient is always taken from the session; any patientId a client sends
// is not part of this schema and is therefore dropped.
export const createAppointmentSchema = z.object({
  doctorId: idSchema,
  startAt: z.iso
    .datetime({
      offset: true,
      error: 'Appointment time must be an ISO 8601 date-time with an offset.',
    })
    .transform((value) => new Date(value)),
});

export const doctorListQuerySchema = z.object({
  specializationId: idSchema.optional(),
  q: z.string().trim().max(100).optional(),
});

export const availabilityQuerySchema = z.object({ date: dateSchema });

export const doctorAppointmentsQuerySchema = z.object({ date: dateSchema.optional() });

export const adminAppointmentsQuerySchema = z.object({
  status: z.enum(['BOOKED', 'CANCELLED', 'COMPLETED']).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

const timeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be in the form HH:MM.');

const availabilityWindow = z
  .object({
    dayOfWeek: z
      .number()
      .int()
      .min(0, 'Day of week must be between 0 and 6.')
      .max(6, 'Day of week must be between 0 and 6.'),
    startTime: timeOfDay,
    endTime: timeOfDay,
  })
  .refine((window) => window.startTime < window.endTime, {
    error: 'End time must be after start time.',
    path: ['endTime'],
  });

const availability = z
  .array(availabilityWindow)
  .max(50)
  .refine(
    (windows) => {
      // Windows on the same day must not overlap each other.
      const sorted = [...windows].sort(
        (a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime),
      );
      return sorted.every(
        (window, index) =>
          index === 0 ||
          sorted[index - 1].dayOfWeek !== window.dayOfWeek ||
          sorted[index - 1].endTime <= window.startTime,
      );
    },
    { error: 'Availability windows on the same day must not overlap.' },
  );

const doctorProfile = {
  specializationId: idSchema,
  bio: z.string().trim().max(2000, 'Bio is too long.').nullable().optional(),
  experienceYears: z.number().int().min(0, 'Years of experience cannot be negative.').max(80),
  consultationFee: z.number().min(0, 'Consultation fee cannot be negative.').max(99_999_999),
  isActive: z.boolean().optional(),
  availability: availability.optional(),
};

export const createDoctorSchema = z.object({
  name: personName,
  email,
  password,
  phone: phone.optional(),
  ...doctorProfile,
});

export const updateDoctorSchema = z
  .object({
    name: personName,
    phone: phone.nullable(),
    ...doctorProfile,
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, { error: 'Nothing to update.' });

export type AvailabilityWindowInput = z.output<typeof availabilityWindow>;
export type CreateDoctorInput = z.output<typeof createDoctorSchema>;
export type UpdateDoctorInput = z.output<typeof updateDoctorSchema>;

/** Slot length written for every availability row an admin creates. */
export const AVAILABILITY_SLOT_MINUTES = SLOT_DURATION_MINUTES;
