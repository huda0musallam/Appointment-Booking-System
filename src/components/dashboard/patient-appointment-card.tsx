'use client';

import { useState } from 'react';
import { BookingServiceError, cancelAppointment } from '@/services/bookingService';
import type { Appointment } from '@/types/booking';
import { getDoctor, getSpecialty } from '@/services/bookingService';

type Props = {
  appointment: Appointment;
  now: number;
  onCancelled: () => void;
  onUnauthorized: () => void;
};

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value));
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(
    new Date(value),
  );
}

function statusStyle(status: Appointment['status']): { label: string; className: string } {
  switch (status) {
    case 'CANCELLED':
      return {
        label: 'Cancelled',
        className: 'bg-[#FCE8EA] text-[#9F2331] dark:bg-[#47252C] dark:text-[#FFB4BC]',
      };
    case 'COMPLETED':
      return {
        label: 'Completed',
        className: 'bg-[#E9E4F4] text-[#51445F] dark:bg-[#352F43] dark:text-[#E4D4ED]',
      };
    default:
      return {
        label: 'Confirmed',
        className: 'bg-[#DDF3EC] text-[#145C46] dark:bg-[#193C32] dark:text-[#A4E6CD]',
      };
  }
}

export function PatientAppointmentCard({ appointment, now, onCancelled, onUnauthorized }: Props) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState('');
  const doctor = getDoctor(appointment.doctorId);
  const specialty = getSpecialty(appointment.specialtyId);
  const cancellable =
    appointment.status === 'BOOKED' &&
    now > 0 &&
    new Date(appointment.startAt).getTime() - now >= 12 * 60 * 60 * 1000;
  const status = statusStyle(appointment.status);

  async function confirmCancellation() {
    setIsCancelling(true);
    setError('');
    try {
      await cancelAppointment(appointment.id);
      setDialogOpen(false);
      onCancelled();
    } catch (caught) {
      if (caught instanceof BookingServiceError && caught.status === 401) {
        onUnauthorized();
        return;
      }
      setError(caught instanceof Error ? caught.message : 'We could not cancel this appointment.');
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <>
      <article className="rounded-lg border border-[#DCE6E6] bg-white p-5 dark:border-[#344A51] dark:bg-[#192A30] sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#E0F2F2] text-sm font-bold text-[#005B5B] dark:bg-[#203D40] dark:text-[#A0E2E2]">
            {doctor?.initials ?? 'DR'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold">{doctor?.name ?? 'Doctor'}</h3>
              <span className={`rounded px-2 py-1 text-xs font-medium ${status.className}`}>
                {status.label}
              </span>
            </div>
            <p className="mt-1 text-sm text-[#526C70] dark:text-[#ADC2C5]">
              {specialty?.name ?? 'Specialty'}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#526C70] dark:text-[#ADC2C5]">
              <span>{formatDate(appointment.startAt)}</span>
              <span className="tabular-nums">
                {formatTime(appointment.startAt)} – {formatTime(appointment.endAt)}
              </span>
            </div>
          </div>
          {cancellable && (
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="min-h-11 rounded-md border border-[#DCE6E6] px-4 text-sm font-semibold text-[#526C70] hover:border-[#B42332] hover:text-[#B42332] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005B5B] dark:border-[#344A51] dark:text-[#ADC2C5] dark:hover:text-[#FF9CA5]"
            >
              Cancel appointment
            </button>
          )}
        </div>
        {appointment.status === 'BOOKED' &&
          !cancellable &&
          now > 0 &&
          new Date(appointment.startAt).getTime() > now && (
            <p className="mt-4 border-t border-[#DCE6E6] pt-3 text-xs text-[#526C70] dark:border-[#344A51] dark:text-[#ADC2C5]">
              Cancellation is unavailable within 12 hours of your appointment.
            </p>
          )}
      </article>

      {dialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101C20]/55 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isCancelling) setDialogOpen(false);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`cancel-title-${appointment.id}`}
            aria-describedby={`cancel-description-${appointment.id}`}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && !isCancelling) setDialogOpen(false);
            }}
            className="w-full max-w-md rounded-lg border border-[#DCE6E6] bg-white p-6 shadow-xl dark:border-[#344A51] dark:bg-[#192A30]"
          >
            <h2 id={`cancel-title-${appointment.id}`} className="text-lg font-bold">
              Cancel this appointment?
            </h2>
            <p
              id={`cancel-description-${appointment.id}`}
              className="mt-2 text-sm leading-6 text-[#526C70] dark:text-[#ADC2C5]"
            >
              Your appointment with {doctor?.name ?? 'your doctor'} on{' '}
              {formatDate(appointment.startAt)} at {formatTime(appointment.startAt)} will be
              cancelled.
            </p>
            {error && (
              <p role="alert" className="mt-3 text-sm text-[#B42332] dark:text-[#FF9CA5]">
                {error}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                autoFocus
                disabled={isCancelling}
                onClick={() => setDialogOpen(false)}
                className="min-h-11 rounded-md border border-[#DCE6E6] px-4 text-sm font-semibold disabled:opacity-50 dark:border-[#344A51]"
              >
                Keep appointment
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => void confirmCancellation()}
                className="min-h-11 rounded-md bg-[#B42332] px-4 text-sm font-semibold text-white disabled:opacity-60 dark:bg-[#FF9CA5] dark:text-[#38151A]"
              >
                {isCancelling ? 'Cancelling…' : 'Confirm cancellation'}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
