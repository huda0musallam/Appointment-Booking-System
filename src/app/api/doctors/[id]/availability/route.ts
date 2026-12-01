import { ok, parseWith, route } from '@/lib/api';
import { CLINIC_TIME_ZONE } from '@/lib/clinic';
import { getAvailableSlots } from '@/lib/server/availability';
import { getDoctor } from '@/lib/server/catalog';
import { availabilityQuerySchema, idSchema } from '@/lib/validation';
import { db } from '@/prisma/db';

// GET /api/doctors/:id/availability?date=YYYY-MM-DD — bookable slots on a clinic date.
export const GET = route(
  async (request, context: RouteContext<'/api/doctors/[id]/availability'>) => {
    const { id } = await context.params;
    const doctorId = parseWith(idSchema, id);
    const { date } = parseWith(availabilityQuerySchema, {
      date: request.nextUrl.searchParams.get('date') ?? undefined,
    });

    await getDoctor(doctorId); // 404 for an unknown or inactive doctor
    const slots = await getAvailableSlots(db.orm, doctorId, date, new Date());

    return ok({ doctorId, date, timeZone: CLINIC_TIME_ZONE, slots });
  },
);
