'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BookingServiceError,
  createAppointment,
  listDoctors,
  listSpecialties,
  loadTimeSlots,
} from '@/services/bookingService';
import type { BookingSelection, Doctor, Slot, Specialty } from '@/types/booking';

const steps = ['Specialty', 'Doctor', 'Date & time', 'Review'];
const emptySelection: BookingSelection = {
  specialtyId: null,
  doctorId: null,
  date: null,
  time: null,
};

function formatDate(date: string | null): string {
  if (!date) return 'Choose a date';
  return new Intl.DateTimeFormat('en', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Asia/Riyadh',
  }).format(new Date(`${date}T12:00:00+03:00`));
}

function todayDate(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const part = (type: 'year' | 'month' | 'day') =>
    parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function BookingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [selection, setSelection] = useState<BookingSelection>(emptySelection);
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [isLoadingDoctors, setIsLoadingDoctors] = useState(false);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const eligibleDoctors = doctors;
  const doctor = doctors.find((item) => item.id === selection.doctorId);
  const specialty = specialties.find((item) => item.id === selection.specialtyId);
  const canContinue = [
    Boolean(selection.specialtyId),
    Boolean(selection.doctorId),
    Boolean(selection.date && selection.time),
    true,
  ][step];

  useEffect(() => {
    let active = true;
    void listSpecialties()
      .then((result) => {
        if (active) setSpecialties(result);
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'We could not load specialties.');
        }
      })
      .finally(() => {
        if (active) setIsLoadingCatalog(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selection.specialtyId) return;
    let active = true;
    void listDoctors(selection.specialtyId)
      .then((result) => {
        if (active) setDoctors(result);
      })
      .catch((caught: unknown) => {
        if (active)
          setError(caught instanceof Error ? caught.message : 'We could not load doctors.');
      })
      .finally(() => {
        if (active) setIsLoadingDoctors(false);
      });
    return () => {
      active = false;
    };
  }, [selection.specialtyId]);

  useEffect(() => {
    if (!selection.date || !selection.doctorId) {
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      void loadTimeSlots(selection.date!, selection.doctorId!)
        .then((result) => {
          if (active) {
            setSlots(result);
            setError('');
          }
        })
        .catch((caught: unknown) => {
          if (active)
            setError(
              caught instanceof Error ? caught.message : 'We could not load available times.',
            );
        })
        .finally(() => {
          if (active) setIsLoadingSlots(false);
        });
    }, 120);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [selection.date, selection.doctorId]);

  function continueStep() {
    if (!canContinue || step >= 3) return;
    setError('');
    setStep((current) => current + 1);
  }

  function goBack() {
    setError('');
    setStep((current) => Math.max(0, current - 1));
  }

  function resetWizard() {
    setStep(0);
    setSelection(emptySelection);
    setSlots([]);
    setIsLoadingSlots(false);
    setError('');
  }

  async function confirmBooking() {
    if (!selection.specialtyId || !selection.doctorId || !selection.date || !selection.time) {
      setError('Please complete each step before confirming.');
      return;
    }
    setIsSubmitting(true);
    setError('');
    try {
      await createAppointment({
        doctorId: selection.doctorId,
        date: selection.date,
        time: selection.time,
      });
      resetWizard();
      window.sessionStorage.setItem('cura.booking.notice', 'Your appointment is confirmed.');
      router.push('/patient/appointments');
    } catch (caught) {
      if (caught instanceof BookingServiceError && caught.status === 401) {
        router.replace('/login?redirect=/booking');
        return;
      }
      if (caught instanceof BookingServiceError && caught.status === 403) {
        setError('Your account is not allowed to book an appointment.');
        return;
      }
      if (caught instanceof BookingServiceError && caught.status === 409) {
        setError('This appointment is no longer available. Please choose another time.');
        setSelection((current) => ({ ...current, time: null }));
        setStep(2);
        setIsLoadingSlots(true);
        try {
          setSlots(await loadTimeSlots(selection.date, selection.doctorId));
        } catch {
          setError('This time was taken, and we could not refresh availability. Please try again.');
        } finally {
          setIsLoadingSlots(false);
        }
      } else {
        setError(
          caught instanceof Error
            ? caught.message
            : 'We could not confirm your appointment. Please try again.',
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-[900px] gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section className="min-w-0">
        <ol className="mb-7 flex items-center gap-2" aria-label="Booking progress">
          {steps.map((label, index) => (
            <li key={label} className="flex flex-1 items-center gap-2">
              <span
                aria-current={index === step ? 'step' : undefined}
                className={`flex size-8 shrink-0 items-center justify-center rounded-md text-sm font-semibold ${index <= step ? 'bg-[#005B5B] text-white dark:bg-[#69C3C5] dark:text-[#10282A]' : 'bg-[#EDF3F3] text-[#526C70] dark:bg-[#24363D] dark:text-[#ADC2C5]'}`}
              >
                {index < step ? '✓' : index + 1}
              </span>
              <span
                className={`hidden text-sm sm:block ${index === step ? 'font-semibold text-[#005B5B] dark:text-[#69C3C5]' : 'text-[#526C70] dark:text-[#ADC2C5]'}`}
              >
                {label}
              </span>
              {index < steps.length - 1 && (
                <span className="h-px flex-1 bg-[#DCE6E6] dark:bg-[#344A51]" />
              )}
            </li>
          ))}
        </ol>
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-[#526C70] dark:text-[#ADC2C5]">
          Step {step + 1} of 4
        </p>
        <h2 className="mb-2 text-2xl font-bold tracking-tight">
          {
            [
              'Choose a specialty',
              'Choose your doctor',
              'Pick a date & time',
              'Review your appointment',
            ][step]
          }
        </h2>
        <p className="mb-6 text-sm text-[#526C70] dark:text-[#ADC2C5]">
          {
            [
              'Start by choosing the kind of care you need.',
              'Choose a doctor who can help with your care.',
              'Select a convenient time for your visit.',
              'Check the details before confirming your visit.',
            ][step]
          }
        </p>

        {error && (
          <p
            role="alert"
            className="mb-5 rounded-md border border-[#F0C8CC] bg-[#FCE8EA] px-4 py-3 text-sm text-[#9F2331] dark:border-[#70434A] dark:bg-[#47252C] dark:text-[#FFB4BC]"
          >
            {error}
          </p>
        )}

        {step === 0 && isLoadingCatalog && (
          <p role="status" className="rounded-lg bg-white p-5 text-sm text-[#526C70]">
            Loading specialties…
          </p>
        )}
        {step === 0 && !isLoadingCatalog && specialties.length === 0 && !error && (
          <p className="rounded-lg border border-dashed border-[#DCE6E6] p-8 text-center text-sm text-[#526C70]">
            No specialties are available right now.
          </p>
        )}
        {step === 0 && !isLoadingCatalog && (
          <div className="grid gap-3 sm:grid-cols-2">
            {specialties.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelection({ specialtyId: item.id, doctorId: null, date: null, time: null });
                  setDoctors([]);
                  setIsLoadingDoctors(true);
                  setSlots([]);
                  setError('');
                }}
                className={`flex min-h-28 items-start gap-4 rounded-lg border p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005B5B] ${selection.specialtyId === item.id ? 'border-[#00999F] bg-[#E0F2F2] dark:bg-[#203D40]' : 'border-[#DCE6E6] bg-white hover:border-[#69C3C5] dark:border-[#344A51] dark:bg-[#192A30] dark:hover:border-[#69C3C5]'}`}
                aria-pressed={selection.specialtyId === item.id}
              >
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-md bg-[#EEE8F2] text-xl text-[#51445F] dark:bg-[#352F43] dark:text-[#E4D4ED]"
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span>
                  <span className="block font-semibold">{item.name}</span>
                  <span className="mt-1 block text-sm text-[#526C70] dark:text-[#ADC2C5]">
                    {item.description ?? 'Explore care with one of our clinicians.'}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-3">
            {isLoadingDoctors && (
              <p role="status" className="text-sm text-[#526C70]">
                Loading doctors…
              </p>
            )}
            {eligibleDoctors.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelection((current) => ({
                    ...current,
                    doctorId: item.id,
                    date: null,
                    time: null,
                  }));
                  setSlots([]);
                  setIsLoadingSlots(false);
                  setError('');
                }}
                className={`flex items-center gap-4 rounded-lg border p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005B5B] ${selection.doctorId === item.id ? 'border-[#00999F] bg-[#E0F2F2] dark:bg-[#203D40]' : 'border-[#DCE6E6] bg-white hover:border-[#69C3C5] dark:border-[#344A51] dark:bg-[#192A30]'}`}
                aria-pressed={selection.doctorId === item.id}
              >
                <span
                  className={`flex size-12 shrink-0 items-center justify-center rounded-full text-sm font-bold ${item.accent === 'mint' ? 'bg-[#DDF3EC] text-[#145C46]' : item.accent === 'lavender' ? 'bg-[#E9E4F4] text-[#51445F]' : item.accent === 'peach' ? 'bg-[#FBE9DF] text-[#754938]' : 'bg-[#E4EEF7] text-[#31536F]'}`}
                >
                  {item.initials}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{item.name}</span>
                  <span className="mt-1 block text-sm text-[#526C70] dark:text-[#ADC2C5]">
                    {item.title} · {item.experienceYears} years experience
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold">
                  ${item.consultationFee}
                  <span className="block text-right text-xs font-normal text-[#526C70] dark:text-[#ADC2C5]">
                    per visit
                  </span>
                </span>
              </button>
            ))}
            {!isLoadingDoctors && eligibleDoctors.length === 0 && (
              <p className="rounded-lg border border-dashed border-[#DCE6E6] p-8 text-center text-sm text-[#526C70] dark:border-[#344A51] dark:text-[#ADC2C5]">
                No doctors are listed for this specialty yet.
              </p>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <label className="block max-w-xs text-sm font-medium">
              Appointment date
              <input
                type="date"
                min={todayDate()}
                value={selection.date ?? ''}
                onChange={(event) => {
                  setSelection((current) => ({
                    ...current,
                    date: event.target.value || null,
                    time: null,
                  }));
                  setSlots([]);
                  setIsLoadingSlots(Boolean(event.target.value));
                  setError('');
                }}
                className="mt-2 block h-11 w-full rounded-md border border-[#A5B7B9] bg-white px-3 text-sm text-[#243B40] outline-none focus:border-[#005B5B] focus:ring-2 focus:ring-[#005B5B]/20 dark:border-[#617980] dark:bg-[#192A30] dark:text-[#E8F2F2] dark:focus:border-[#69C3C5]"
              />
            </label>
            {selection.date && (
              <div>
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <h3 className="font-semibold">Available times</h3>
                  <span className="text-xs text-[#526C70] dark:text-[#ADC2C5]">
                    Clinic time (Asia/Riyadh) · 20 min visits
                  </span>
                </div>
                {isLoadingSlots ? (
                  <div role="status" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {Array.from({ length: 8 }, (_, index) => (
                      <span
                        key={index}
                        className="h-11 animate-pulse rounded-md bg-[#EDF3F3] dark:bg-[#24363D]"
                      />
                    ))}
                    <span className="sr-only">Loading available times</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {slots.map(({ time }) => (
                      <button
                        type="button"
                        key={time}
                        onClick={() => {
                          setSelection((current) => ({ ...current, time }));
                          setError('');
                        }}
                        className={`min-h-11 rounded-md border px-2 text-sm font-medium tabular-nums ${selection.time === time ? 'border-[#005B5B] bg-[#005B5B] text-white dark:border-[#69C3C5] dark:bg-[#69C3C5] dark:text-[#10282A]' : 'border-[#DCE6E6] bg-white hover:border-[#00999F] dark:border-[#344A51] dark:bg-[#192A30] dark:hover:border-[#69C3C5]'}`}
                        aria-pressed={selection.time === time}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                )}
                {!isLoadingSlots && slots.length === 0 && (
                  <p className="rounded-lg bg-[#EDF3F3] p-4 text-sm text-[#526C70] dark:bg-[#24363D] dark:text-[#ADC2C5]">
                    No available times for this date. Please choose another day.
                  </p>
                )}
                <p className="mt-3 text-xs text-[#526C70] dark:text-[#ADC2C5]">
                  Times shown are currently available. The clinic schedule excludes the 13:00–14:00
                  lunch break.
                </p>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="rounded-lg border border-[#DCE6E6] bg-white p-5 dark:border-[#344A51] dark:bg-[#192A30]">
            <h3 className="mb-4 font-semibold">Appointment details</h3>
            <dl className="divide-y divide-[#DCE6E6] text-sm dark:divide-[#344A51]">
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-[#526C70] dark:text-[#ADC2C5]">Specialty</dt>
                <dd className="font-medium">{specialty?.name}</dd>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-[#526C70] dark:text-[#ADC2C5]">Doctor</dt>
                <dd className="font-medium">{doctor?.name}</dd>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-[#526C70] dark:text-[#ADC2C5]">Date</dt>
                <dd className="text-right font-medium">{formatDate(selection.date)}</dd>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-[#526C70] dark:text-[#ADC2C5]">Time</dt>
                <dd className="font-medium tabular-nums">{selection.time} · 20 min</dd>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-[#526C70] dark:text-[#ADC2C5]">Consultation fee</dt>
                <dd className="font-semibold">${doctor?.consultationFee}</dd>
              </div>
            </dl>
            <p className="mt-4 rounded-md bg-[#EDF3F3] px-3 py-2 text-xs text-[#526C70] dark:bg-[#24363D] dark:text-[#ADC2C5]">
              Your appointment will be confirmed by the clinic booking service.
            </p>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between border-t border-[#DCE6E6] pt-5 dark:border-[#344A51]">
          <button
            type="button"
            onClick={goBack}
            disabled={step === 0 || isSubmitting}
            className="min-h-11 rounded-md border border-[#DCE6E6] px-4 text-sm font-semibold disabled:invisible dark:border-[#344A51]"
          >
            Back
          </button>
          {step < 3 ? (
            <button
              type="button"
              onClick={continueStep}
              disabled={!canContinue || isLoadingSlots}
              className="min-h-11 rounded-md bg-[#005B5B] px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#69C3C5] dark:text-[#10282A]"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void confirmBooking()}
              disabled={isSubmitting}
              className="min-h-11 rounded-md bg-[#005B5B] px-5 text-sm font-semibold text-white disabled:opacity-60 dark:bg-[#69C3C5] dark:text-[#10282A]"
            >
              {isSubmitting ? 'Confirming…' : 'Confirm appointment'}
            </button>
          )}
        </div>
      </section>

      <aside className="h-fit rounded-lg border border-[#DCE6E6] bg-white p-5 dark:border-[#344A51] dark:bg-[#192A30] lg:sticky lg:top-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold">Your visit</h2>
          <span className="rounded bg-[#EEE8F2] px-2 py-1 text-[11px] font-semibold text-[#51445F] dark:bg-[#352F43] dark:text-[#E4D4ED]">
            DEMO
          </span>
        </div>
        <div className="space-y-4 text-sm">
          <div>
            <p className="text-xs text-[#526C70] dark:text-[#ADC2C5]">Specialty</p>
            <p className="mt-1 font-medium">{specialty?.name ?? 'Not selected'}</p>
          </div>
          <div>
            <p className="text-xs text-[#526C70] dark:text-[#ADC2C5]">Doctor</p>
            <p className="mt-1 font-medium">{doctor?.name ?? 'Not selected'}</p>
          </div>
          <div>
            <p className="text-xs text-[#526C70] dark:text-[#ADC2C5]">Date & time</p>
            <p className="mt-1 font-medium">
              {selection.date ? formatDate(selection.date) : 'Not selected'}
            </p>
            <p className="mt-1 tabular-nums text-[#526C70] dark:text-[#ADC2C5]">
              {selection.time ?? '—'}
            </p>
          </div>
          {doctor && (
            <div className="border-t border-[#DCE6E6] pt-4 dark:border-[#344A51]">
              <p className="text-xs text-[#526C70] dark:text-[#ADC2C5]">Consultation fee</p>
              <p className="mt-1 text-lg font-bold">${doctor.consultationFee}</p>
            </div>
          )}
        </div>
        <p className="mt-5 text-xs leading-5 text-[#526C70] dark:text-[#ADC2C5]">
          Appointments are confirmed immediately after booking.
        </p>
      </aside>
    </div>
  );
}
