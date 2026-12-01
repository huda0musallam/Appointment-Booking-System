'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarDays, ChartNoAxesCombined, ClipboardList, Clock3, UserRound } from 'lucide-react';
import { DashboardMetric, DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { BookingServiceError, listDoctorAppointments } from '@/services/bookingService';
import { AuthServiceError, getCurrentUser, getDashboardPath, type AuthUser } from '@/services/auth';
import type { DoctorAppointment } from '@/types/booking';

const navigation = [
  { label: 'Overview', href: '#overview', icon: ChartNoAxesCombined },
  { label: 'Appointments', href: '#appointments', icon: ClipboardList },
  { label: 'Profile', href: '#profile', icon: UserRound },
];

function clinicDate(value: Date | string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(value));
  const part = (type: 'year' | 'month' | 'day') =>
    parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Asia/Riyadh',
  }).format(new Date(value));
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat('en', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Riyadh',
  }).format(new Date(value));
}

function statusLabel(status: DoctorAppointment['status']): string {
  switch (status) {
    case 'CANCELLED':
      return 'Cancelled';
    case 'COMPLETED':
      return 'Completed';
    default:
      return 'Booked';
  }
}

export function DoctorDashboard() {
  const router = useRouter();
  const [doctor, setDoctor] = useState<AuthUser | null>(null);
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [now, setNow] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    setError('');
    try {
      const user = await getCurrentUser();
      if (!user) {
        router.replace('/login?redirect=/doctor/dashboard');
        return;
      }
      if (user.role !== 'DOCTOR') {
        router.replace(getDashboardPath(user.role));
        return;
      }
      const result = await listDoctorAppointments();
      setDoctor(user);
      setAppointments(result);
    } catch (caught) {
      if (
        (caught instanceof AuthServiceError || caught instanceof BookingServiceError) &&
        caught.status === 401
      ) {
        router.replace('/login?redirect=/doctor/dashboard');
        return;
      }
      if (
        (caught instanceof AuthServiceError || caught instanceof BookingServiceError) &&
        caught.status === 403
      ) {
        router.replace('/login');
        return;
      }
      setError(caught instanceof Error ? caught.message : 'We could not load your schedule.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void refresh(), 0);
    const handleFocus = () => void refresh();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    const interval = window.setInterval(() => void refresh(), 60_000);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearTimeout(initialLoad);
      window.clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refresh]);

  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0);
    const interval = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
    };
  }, []);

  const statistics = useMemo(() => {
    if (now === null) return { today: 0, upcoming: 0, completed: 0 };
    const today = clinicDate(new Date(now));
    const month = today.slice(0, 7);
    const nextWeek = now + 7 * 24 * 60 * 60 * 1000;
    return {
      today: appointments.filter(
        (item) => item.status === 'BOOKED' && clinicDate(item.startAt) === today,
      ).length,
      upcoming: appointments.filter((item) => {
        const start = new Date(item.startAt).getTime();
        return item.status === 'BOOKED' && start >= now && start <= nextWeek;
      }).length,
      completed: appointments.filter(
        (item) => item.status === 'COMPLETED' && clinicDate(item.startAt).startsWith(month),
      ).length,
    };
  }, [appointments, now]);

  return (
    <DashboardShell
      role="Doctor"
      name={doctor?.name ?? 'Doctor'}
      navItems={navigation}
      showDemoNotice={false}
    >
      <section id="overview" className="scroll-mt-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-primary">Doctor overview</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {doctor ? `Welcome, ${doctor.name}` : 'Your schedule'}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Your appointments and patient details, updated from the clinic schedule.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={isRefreshing}
            className="min-h-10 rounded-md border border-border bg-card px-4 text-sm font-semibold text-foreground disabled:opacity-60"
          >
            {isRefreshing ? 'Refreshing…' : 'Refresh schedule'}
          </button>
        </div>
        {error && (
          <div
            role="alert"
            className="mt-5 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
          >
            <p>{error}</p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <DashboardMetric
            label="Today's appointments"
            value={isLoading || now === null ? '—' : String(statistics.today)}
            note="Booked for today"
            icon={CalendarDays}
          />
          <DashboardMetric
            label="Upcoming this week"
            value={isLoading || now === null ? '—' : String(statistics.upcoming)}
            note="Next seven days"
            icon={Clock3}
          />
          <DashboardMetric
            label="Completed this month"
            value={isLoading || now === null ? '—' : String(statistics.completed)}
            note="Completed visits"
            icon={ChartNoAxesCombined}
          />
        </div>
      </section>

      <section id="appointments" className="scroll-mt-6">
        <Card>
          <CardContent padding="none">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
              <div>
                <h2 className="font-semibold text-card-foreground">Appointment schedule</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Patient details are visible only to the authenticated doctor.
                </p>
              </div>
              <Badge variant="outline" className="rounded-sm">
                {isLoading ? 'Loading' : `${appointments.length} appointments`}
              </Badge>
            </div>
            {isLoading ? (
              <div role="status" className="space-y-3 p-5">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="h-12 animate-pulse rounded-md bg-muted" />
                ))}
                <span className="sr-only">Loading your appointment schedule</span>
              </div>
            ) : appointments.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                You do not have any appointments yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="bg-muted/70 text-xs text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Patient
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Date & time
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {appointments.map((appointment) => (
                      <tr key={appointment.id}>
                        <td className="px-5 py-4">
                          <span className="block font-medium text-card-foreground">
                            {appointment.patient.name}
                          </span>
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {appointment.patient.phone ?? 'No phone provided'}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-muted-foreground">
                          <span className="block">{formatDate(appointment.startAt)}</span>
                          <span className="mt-1 block tabular-nums text-xs">
                            {formatTime(appointment.startAt)} – {formatTime(appointment.endAt)}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <Badge
                            variant={appointment.status === 'BOOKED' ? 'success' : 'secondary'}
                            className="rounded-sm"
                          >
                            {statusLabel(appointment.status)}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <section id="profile" className="scroll-mt-6">
        <Card>
          <CardContent>
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                <UserRound size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-semibold text-card-foreground">Account information</h2>
                <p className="text-sm text-muted-foreground">
                  Loaded from your authenticated session
                </p>
              </div>
            </div>
            {doctor && (
              <dl className="mt-5 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Name</dt>
                  <dd className="mt-1 text-sm font-medium text-foreground">{doctor.name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Email</dt>
                  <dd className="mt-1 text-sm font-medium text-foreground">{doctor.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Phone</dt>
                  <dd className="mt-1 text-sm font-medium text-foreground">
                    {doctor.phone ?? 'Not provided'}
                  </dd>
                </div>
              </dl>
            )}
          </CardContent>
        </Card>
      </section>
    </DashboardShell>
  );
}
