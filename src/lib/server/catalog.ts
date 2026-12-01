// Public catalog: specializations and doctors. Only fields that are safe to
// show to anyone are returned; account data such as email or password hash
// never leaves the database here.

import { db } from '@/prisma/db';
import { apiErrors } from '@/lib/api';

export type DoctorSummary = {
  id: string;
  name: string;
  bio: string | null;
  experienceYears: number;
  consultationFee: number;
  isActive: boolean;
  specialization: { id: string; name: string };
};

function doctorQuery() {
  return db.orm.public.Doctor.select('id', 'bio', 'experienceYears', 'consultationFee', 'isActive')
    .include('user', (user) => user.select('name'))
    .include('specialization', (specialization) => specialization.select('id', 'name'));
}

type DoctorRow = Awaited<ReturnType<ReturnType<typeof doctorQuery>['first']>>;

/**
 * Unwraps a to-one relation. The ORM types every included to-one relation as
 * nullable, but these are backed by NOT NULL foreign keys, so a missing row
 * means broken data and should fail loudly instead of being hidden.
 */
export function present<T>(value: T | null, relation: string): T {
  if (value === null) throw new Error(`Required relation is missing: ${relation}`);
  return value;
}

function toDoctorSummary(row: NonNullable<DoctorRow>): DoctorSummary {
  const specialization = present(row.specialization, 'Doctor.specialization');
  return {
    id: row.id,
    name: present(row.user, 'Doctor.user').name,
    bio: row.bio,
    experienceYears: row.experienceYears,
    consultationFee: Number(row.consultationFee),
    isActive: row.isActive,
    specialization: { id: specialization.id, name: specialization.name },
  };
}

export async function listSpecializations() {
  return db.orm.public.Specialization.select('id', 'name', 'description')
    .orderBy((specialization) => specialization.name.asc())
    .all();
}

/** Active doctors, optionally filtered by specialization and by name. */
export async function listDoctors(filters: {
  specializationId?: string;
  q?: string;
}): Promise<DoctorSummary[]> {
  const rows = filters.specializationId
    ? await doctorQuery()
        .where({ isActive: true, specializationId: filters.specializationId })
        .orderBy((doctor) => doctor.experienceYears.desc())
        .all()
    : await doctorQuery()
        .where({ isActive: true })
        .orderBy((doctor) => doctor.experienceYears.desc())
        .all();

  const doctors = rows.map(toDoctorSummary);
  const search = filters.q?.toLocaleLowerCase();
  if (!search) return doctors;

  // The clinic has a handful of doctors, so the name search runs in memory.
  return doctors.filter(
    (doctor) =>
      doctor.name.toLocaleLowerCase().includes(search) ||
      doctor.specialization.name.toLocaleLowerCase().includes(search),
  );
}

/** One active doctor. Inactive doctors are hidden from the public catalog. */
export async function getDoctor(id: string): Promise<DoctorSummary> {
  const row = await doctorQuery().where({ id, isActive: true }).first();
  if (!row) throw apiErrors.notFound('Doctor not found.');
  return toDoctorSummary(row);
}

/** One doctor regardless of active state, for admin responses. */
export async function getDoctorForAdmin(id: string): Promise<DoctorSummary> {
  const row = await doctorQuery().where({ id }).first();
  if (!row) throw apiErrors.notFound('Doctor not found.');
  return toDoctorSummary(row);
}
