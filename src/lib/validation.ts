// Zod schemas for every request body, route id, and query parameter.
// Messages are Arabic because the frontend may show them next to form fields.

import { z } from 'zod';
import { SLOT_DURATION_MINUTES, isValidClinicDate } from './clinic.ts';

const email = z
  .string({ error: 'البريد الإلكتروني مطلوب' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'البريد الإلكتروني غير صحيح' }).max(254, 'البريد الإلكتروني طويل جداً'));

const password = z
  .string({ error: 'كلمة المرور مطلوبة' })
  .min(8, 'كلمة المرور يجب ألا تقل عن 8 أحرف')
  .max(128, 'كلمة المرور طويلة جداً');

const personName = z
  .string({ error: 'الاسم مطلوب' })
  .trim()
  .min(2, 'الاسم يجب ألا يقل عن حرفين')
  .max(100, 'الاسم طويل جداً');

const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9][0-9\s-]{6,18}$/, 'رقم الهاتف غير صحيح');

export const idSchema = z.uuid({ error: 'المعرّف غير صحيح' });

export const dateSchema = z
  .string({ error: 'التاريخ مطلوب' })
  .refine(isValidClinicDate, 'التاريخ يجب أن يكون بصيغة YYYY-MM-DD');

export const registerSchema = z.object({
  name: personName,
  email,
  password,
  phone: phone.optional(),
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'كلمة المرور مطلوبة' }).min(1, 'كلمة المرور مطلوبة').max(128),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: z.string({ error: 'رمز الاستعادة مطلوب' }).min(1, 'رمز الاستعادة مطلوب').max(1000),
  password,
});

// The patient is always taken from the session; any patientId a client sends
// is not part of this schema and is therefore dropped.
export const createAppointmentSchema = z.object({
  doctorId: idSchema,
  startAt: z.iso
    .datetime({ offset: true, error: 'وقت الموعد يجب أن يكون بصيغة ISO 8601' })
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

const timeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'الوقت يجب أن يكون بصيغة HH:MM');

const availabilityWindow = z
  .object({
    dayOfWeek: z.number().int().min(0, 'اليوم غير صحيح').max(6, 'اليوم غير صحيح'),
    startTime: timeOfDay,
    endTime: timeOfDay,
  })
  .refine((window) => window.startTime < window.endTime, {
    error: 'وقت النهاية يجب أن يكون بعد وقت البداية',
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
    { error: 'فترات الدوام في اليوم نفسه يجب ألا تتداخل' },
  );

const doctorProfile = {
  specializationId: idSchema,
  bio: z.string().trim().max(2000, 'النبذة طويلة جداً').nullable().optional(),
  experienceYears: z.number().int().min(0, 'سنوات الخبرة غير صحيحة').max(80),
  consultationFee: z.number().min(0, 'رسوم الكشف غير صحيحة').max(99_999_999),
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
  .refine((value) => Object.keys(value).length > 0, { error: 'لا توجد بيانات للتحديث' });

export type AvailabilityWindowInput = z.output<typeof availabilityWindow>;
export type CreateDoctorInput = z.output<typeof createDoctorSchema>;
export type UpdateDoctorInput = z.output<typeof updateDoctorSchema>;

/** Slot length written for every availability row an admin creates. */
export const AVAILABILITY_SLOT_MINUTES = SLOT_DURATION_MINUTES;
