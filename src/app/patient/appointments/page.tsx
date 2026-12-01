'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { PatientAppointmentCard } from '@/components/dashboard/patient-appointment-card';
import {
  BookingServiceError,
  listAppointments,
  subscribeToAppointments,
} from '@/services/bookingService';
import type { Appointment, AppointmentTab } from '@/types/booking';

export default function PatientAppointmentsPage() {
  const router = useRouter();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [activeTab, setActiveTab] = useState<AppointmentTab>('upcoming');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [now, setNow] = useState(0);

  const refresh = useCallback(async () => {
    setError('');
    try {
      const result = await listAppointments();
      setAppointments(result);
    } catch (caught) {
      if (caught instanceof BookingServiceError && caught.status === 401) {
        router.replace('/login?redirect=/patient/appointments');
        return;
      }
      setError('We could not load your appointments. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setNow(Date.now());
      const notice = window.sessionStorage.getItem('cura.booking.notice');
      if (notice) {
        setSuccess(notice);
        window.sessionStorage.removeItem('cura.booking.notice');
      }
      void refresh();
    }, 0);
    const unsubscribe = subscribeToAppointments(() => void refresh());
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [refresh]);

  const groups = useMemo(
    () => ({
      upcoming: appointments
        .filter((item) => item.status === 'BOOKED' && new Date(item.startAt).getTime() >= now)
        .sort((a, b) => a.startAt.localeCompare(b.startAt)),
      past: appointments
        .filter(
          (item) =>
            item.status === 'COMPLETED' ||
            (item.status === 'BOOKED' && new Date(item.startAt).getTime() < now),
        )
        .sort((a, b) => b.startAt.localeCompare(a.startAt)),
      cancelled: appointments
        .filter((item) => item.status === 'CANCELLED')
        .sort((a, b) => b.startAt.localeCompare(a.startAt)),
    }),
    [appointments, now],
  );
  const current = groups[activeTab];
  const labels: { key: AppointmentTab; label: string }[] = [
    { key: 'upcoming', label: 'Upcoming' },
    { key: 'past', label: 'Past' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  function handleCancelled() {
    setSuccess('Appointment cancelled.');
    void refresh();
  }

  function startNewAppointment() {
    window.sessionStorage.removeItem('cura.booking.notice');
  }

  return (
    <main className="min-h-screen bg-[#F7FAFA] text-[#243B40] dark:bg-[#101C20] dark:text-[#E8F2F2]">
      <header className="border-b border-[#DCE6E6] bg-white dark:border-[#344A51] dark:bg-[#142329]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="text-xl font-bold tracking-tight text-[#005B5B] dark:text-[#69C3C5]"
          >
            cura<span className="text-[#00999F]">.</span>
          </Link>
          <nav className="flex items-center gap-5 text-sm" aria-label="Patient navigation">
            <Link
              href="/booking"
              onClick={startNewAppointment}
              className="font-medium text-[#526C70] hover:text-[#005B5B] dark:text-[#ADC2C5] dark:hover:text-[#69C3C5]"
            >
              Book appointment
            </Link>
            <span aria-current="page" className="font-semibold text-[#005B5B] dark:text-[#69C3C5]">
              My appointments
            </span>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-sm font-semibold text-[#00999F]">PATIENT DASHBOARD</p>
            <h1 className="text-3xl font-bold tracking-tight">My appointments</h1>
            <p className="mt-2 text-sm text-[#526C70] dark:text-[#ADC2C5]">
              Keep track of your upcoming and past visits.
            </p>
          </div>
          <Link
            href="/booking"
            onClick={startNewAppointment}
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-[#005B5B] px-5 text-sm font-semibold text-white dark:bg-[#69C3C5] dark:text-[#10282A]"
          >
            Book appointment
          </Link>
        </div>
        {success && (
          <div
            role="status"
            className="mt-6 flex items-center justify-between gap-3 rounded-md border border-[#B7DFD2] bg-[#DDF3EC] px-4 py-3 text-sm text-[#145C46] dark:border-[#386153] dark:bg-[#193C32] dark:text-[#A4E6CD]"
          >
            <span>{success}</span>
            <button
              type="button"
              aria-label="Dismiss confirmation"
              onClick={() => setSuccess('')}
              className="font-semibold"
            >
              ×
            </button>
          </div>
        )}
        <div className="mt-8 border-b border-[#DCE6E6] dark:border-[#344A51]">
          <div className="flex gap-5" role="tablist" aria-label="Appointment status">
            {labels.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={activeTab === key}
                onClick={() => setActiveTab(key)}
                className={`-mb-px border-b-2 px-1 pb-3 text-sm font-semibold ${activeTab === key ? 'border-[#005B5B] text-[#005B5B] dark:border-[#69C3C5] dark:text-[#69C3C5]' : 'border-transparent text-[#526C70] hover:text-[#243B40] dark:text-[#ADC2C5] dark:hover:text-[#E8F2F2]'}`}
              >
                {label}
                <span className="ml-2 rounded bg-[#EDF3F3] px-1.5 py-0.5 text-xs dark:bg-[#24363D]">
                  {groups[key].length}
                </span>
              </button>
            ))}
          </div>
        </div>
        <section
          role="tabpanel"
          className="mt-5 space-y-3"
          aria-label={`${activeTab} appointments`}
        >
          {isLoading && (
            <div role="status" className="space-y-3">
              {[0, 1].map((item) => (
                <div
                  key={item}
                  className="h-32 animate-pulse rounded-lg border border-[#DCE6E6] bg-white dark:border-[#344A51] dark:bg-[#192A30]"
                />
              ))}
              <span className="sr-only">Loading appointments</span>
            </div>
          )}
          {!isLoading && error && (
            <div
              role="alert"
              className="rounded-lg border border-[#F0C8CC] bg-[#FCE8EA] p-5 text-sm text-[#9F2331] dark:border-[#70434A] dark:bg-[#47252C] dark:text-[#FFB4BC]"
            >
              <p>{error}</p>
              <button
                type="button"
                onClick={() => void refresh()}
                className="mt-3 font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}
          {!isLoading &&
            !error &&
            current.map((appointment) => (
              <PatientAppointmentCard
                key={appointment.id}
                appointment={appointment}
                now={now}
                onCancelled={handleCancelled}
                onUnauthorized={() => router.replace('/login?redirect=/patient/appointments')}
              />
            ))}
          {!isLoading && !error && current.length === 0 && (
            <div className="rounded-lg border border-dashed border-[#DCE6E6] bg-white px-6 py-12 text-center dark:border-[#344A51] dark:bg-[#192A30]">
              <div
                className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#E0F2F2] text-xl text-[#005B5B] dark:bg-[#203D40] dark:text-[#A0E2E2]"
                aria-hidden="true"
              >
                {activeTab === 'upcoming' ? '♡' : '⌁'}
              </div>
              <h2 className="mt-4 font-semibold">
                {activeTab === 'upcoming'
                  ? 'No upcoming appointments'
                  : activeTab === 'past'
                    ? 'No past appointments'
                    : 'No cancelled appointments'}
              </h2>
              <p className="mt-2 text-sm text-[#526C70] dark:text-[#ADC2C5]">
                {activeTab === 'upcoming'
                  ? 'When you book a visit, you’ll find the details here.'
                  : 'There are no appointments in this list yet.'}
              </p>
              {activeTab === 'upcoming' && (
                <Link
                  href="/booking"
                  className="mt-5 inline-flex min-h-11 items-center rounded-md bg-[#005B5B] px-4 text-sm font-semibold text-white dark:bg-[#69C3C5] dark:text-[#10282A]"
                >
                  Find an appointment
                </Link>
              )}
            </div>
          )}
        </section>
        <p className="mt-8 text-center text-xs text-[#526C70] dark:text-[#ADC2C5]">
          Demo patient view · Appointments are stored in this browser only
        </p>
      </div>
    </main>
  );
}
