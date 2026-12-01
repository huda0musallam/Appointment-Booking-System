// Demo data for development: specializations, doctors with weekly schedules,
// one admin, and one patient. Safe to run repeatedly — existing rows (matched
// by specialization name or account email) are left untouched.
//
// Run with: npm run db:seed
// Every demo account gets the password in SEED_PASSWORD (set in .env).
// All names and details are fictional.

import { hashPassword } from '../src/lib/auth/password.ts';
import { db } from '../src/prisma/db.ts';

const password = process.env['SEED_PASSWORD'];
if (!password || password.length < 8) {
  console.error('SEED_PASSWORD is missing or shorter than 8 characters. Set it in .env.');
  process.exit(1);
}

const SPECIALIZATIONS = [
  { name: 'طب القلب', description: 'تشخيص وعلاج أمراض القلب والأوعية الدموية' },
  { name: 'طب الأطفال', description: 'رعاية صحة الأطفال من الولادة حتى المراهقة' },
  { name: 'الأمراض الجلدية', description: 'علاج أمراض الجلد والشعر والأظافر' },
  { name: 'جراحة العظام', description: 'علاج إصابات وأمراض العظام والمفاصل' },
  { name: 'طب الأسنان', description: 'العناية بصحة الفم والأسنان' },
];

// dayOfWeek: 0 = Sunday ... 6 = Saturday.
const SUNDAY_TO_THURSDAY = [0, 1, 2, 3, 4];
const SATURDAY_TO_WEDNESDAY = [6, 0, 1, 2, 3];

const DOCTORS = [
  {
    name: 'د. سارة الحسن',
    email: 'sara.doctor@clinic.example',
    specialization: 'طب القلب',
    bio: 'استشارية أمراض القلب (بيانات تجريبية).',
    experienceYears: 12,
    consultationFee: '200.00',
    days: SUNDAY_TO_THURSDAY,
    startTime: '09:00:00',
    endTime: '17:00:00',
  },
  {
    name: 'د. خالد العمر',
    email: 'khaled.doctor@clinic.example',
    specialization: 'طب الأطفال',
    bio: 'أخصائي طب الأطفال وحديثي الولادة (بيانات تجريبية).',
    experienceYears: 8,
    consultationFee: '150.00',
    days: SUNDAY_TO_THURSDAY,
    startTime: '09:00:00',
    endTime: '15:00:00',
  },
  {
    name: 'د. ليلى منصور',
    email: 'layla.doctor@clinic.example',
    specialization: 'الأمراض الجلدية',
    bio: 'أخصائية الأمراض الجلدية والتجميل (بيانات تجريبية).',
    experienceYears: 6,
    consultationFee: '180.00',
    days: SATURDAY_TO_WEDNESDAY,
    startTime: '10:00:00',
    endTime: '16:00:00',
  },
  {
    name: 'د. عمر يوسف',
    email: 'omar.doctor@clinic.example',
    specialization: 'جراحة العظام',
    bio: 'استشاري جراحة العظام والمفاصل (بيانات تجريبية).',
    experienceYears: 15,
    consultationFee: '250.00',
    days: SUNDAY_TO_THURSDAY,
    startTime: '11:00:00',
    endTime: '18:00:00',
  },
  {
    name: 'د. نور الخطيب',
    email: 'nour.doctor@clinic.example',
    specialization: 'طب الأسنان',
    bio: 'طبيبة أسنان عامة (بيانات تجريبية).',
    experienceYears: 5,
    consultationFee: '120.00',
    days: SUNDAY_TO_THURSDAY,
    startTime: '09:00:00',
    endTime: '14:00:00',
  },
];

async function ensureAccount(input: {
  name: string;
  email: string;
  role: 'PATIENT' | 'DOCTOR' | 'ADMIN';
  passwordHash: string;
}): Promise<{ id: string; created: boolean }> {
  const existing = await db.orm.public.User.select('id').where({ email: input.email }).first();
  if (existing) return { id: existing.id, created: false };

  const user = await db.orm.public.User.select('id').create({ ...input, phone: null });
  return { id: user.id, created: true };
}

async function main(seedPassword: string): Promise<void> {
  const passwordHash = await hashPassword(seedPassword);
  const summary = { specializations: 0, doctors: 0, accounts: 0 };

  const specializationIds = new Map<string, string>();
  for (const specialization of SPECIALIZATIONS) {
    const existing = await db.orm.public.Specialization.select('id')
      .where({ name: specialization.name })
      .first();
    if (existing) {
      specializationIds.set(specialization.name, existing.id);
      continue;
    }
    const created = await db.orm.public.Specialization.select('id').create(specialization);
    specializationIds.set(specialization.name, created.id);
    summary.specializations += 1;
  }

  for (const account of [
    { name: 'مدير النظام', email: 'admin@clinic.example', role: 'ADMIN' as const },
    { name: 'مريض تجريبي', email: 'patient@clinic.example', role: 'PATIENT' as const },
  ]) {
    const { created } = await ensureAccount({ ...account, passwordHash });
    if (created) summary.accounts += 1;
  }

  for (const doctor of DOCTORS) {
    const specializationId = specializationIds.get(doctor.specialization);
    if (!specializationId) throw new Error(`Unknown specialization: ${doctor.specialization}`);

    await db.transaction(async (tx) => {
      const existing = await tx.orm.public.User.select('id').where({ email: doctor.email }).first();
      if (existing) return;

      const user = await tx.orm.public.User.select('id').create({
        name: doctor.name,
        email: doctor.email,
        passwordHash,
        phone: null,
        role: 'DOCTOR',
      });
      const profile = await tx.orm.public.Doctor.select('id').create({
        userId: user.id,
        specializationId,
        bio: doctor.bio,
        experienceYears: doctor.experienceYears,
        consultationFee: doctor.consultationFee,
        isActive: true,
      });
      for (const dayOfWeek of doctor.days) {
        await tx.orm.public.Availability.create({
          doctorId: profile.id,
          dayOfWeek,
          startTime: doctor.startTime,
          endTime: doctor.endTime,
          slotDurationMinutes: 20,
        });
      }
      summary.doctors += 1;
    });
  }

  console.log(
    `Seed finished: ${summary.specializations} specializations, ${summary.doctors} doctors, ` +
      `${summary.accounts} other accounts created (existing rows were kept).`,
  );
  console.log(
    'Demo sign-ins: admin@clinic.example, patient@clinic.example, *.doctor@clinic.example',
  );
  console.log('Their password is the SEED_PASSWORD value in .env.');
}

try {
  await main(password);
} finally {
  await db.close();
}
