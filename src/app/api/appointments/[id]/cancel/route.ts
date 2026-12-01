import { ok, parseWith, route } from '@/lib/api';
import { requireUser } from '@/lib/auth/session';
import { cancelAppointment } from '@/lib/server/appointments';
import { idSchema } from '@/lib/validation';

// PATCH /api/appointments/:id/cancel — cancel the patient's own appointment.
export const PATCH = route(
  async (_request, context: RouteContext<'/api/appointments/[id]/cancel'>) => {
    const patient = await requireUser('PATIENT');
    const { id } = await context.params;

    const appointment = await cancelAppointment({
      appointmentId: parseWith(idSchema, id),
      patientId: patient.id,
    });
    return ok({ appointment });
  },
);
