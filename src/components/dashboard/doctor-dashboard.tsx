import { CalendarDays, ChartNoAxesCombined, ClipboardList, Clock3, UserRound } from 'lucide-react';
import { DashboardMetric, DashboardShell } from '@/components/dashboard/dashboard-shell';
import { demoAppointments } from '@/components/dashboard/demo-data';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

const navigation = [
  { label: 'Overview', href: '#overview', icon: ChartNoAxesCombined },
  { label: 'Appointments', href: '#appointments', icon: ClipboardList },
  { label: 'Profile', href: '#profile', icon: UserRound },
];

export function DoctorDashboard() {
  return (
    <DashboardShell role="Doctor" name="Dr. Maya Chen" navItems={navigation}>
      <section id="overview" className="scroll-mt-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-primary">Doctor overview</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Good morning, Dr. Chen
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              A sample view of your schedule and profile.
            </p>
          </div>
          <Badge variant="secondary" className="rounded-md">
            Demo profile
          </Badge>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <DashboardMetric
            label="Today's appointments"
            value="2"
            note="Illustrative count"
            icon={CalendarDays}
          />
          <DashboardMetric
            label="Upcoming this week"
            value="5"
            note="Illustrative count"
            icon={Clock3}
          />
          <DashboardMetric
            label="Completed this month"
            value="18"
            note="Illustrative count"
            icon={ChartNoAxesCombined}
          />
        </div>
      </section>

      <section id="appointments" className="scroll-mt-6">
        <Card>
          <CardContent padding="none">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
              <div>
                <h2 className="font-semibold text-card-foreground">Appointments</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Sample schedule · read-only preview
                </p>
              </div>
              <Badge variant="outline" className="rounded-sm">
                Demo records
              </Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-muted/70 text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Patient
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Date & time
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Specialty
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {demoAppointments.map((appointment) => (
                    <tr key={appointment.id}>
                      <td className="px-5 py-4 font-medium text-card-foreground">
                        {appointment.patient}
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">
                        <span className="block">{appointment.date}</span>
                        <span className="mt-1 block tabular-nums text-xs">{appointment.time}</span>
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">{appointment.specialty}</td>
                      <td className="px-5 py-4">
                        <Badge
                          variant={appointment.status === 'Booked' ? 'success' : 'secondary'}
                          className="rounded-sm"
                        >
                          {appointment.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
                <h2 className="font-semibold text-card-foreground">Profile information</h2>
                <p className="text-sm text-muted-foreground">
                  Example details, not a real clinician
                </p>
              </div>
            </div>
            <dl className="mt-5 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Name</dt>
                <dd className="mt-1 text-sm font-medium text-foreground">Dr. Maya Chen</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Specialty</dt>
                <dd className="mt-1 text-sm font-medium text-foreground">Cardiology</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Email</dt>
                <dd className="mt-1 text-sm font-medium text-foreground">maya.chen@example.test</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Experience</dt>
                <dd className="mt-1 text-sm font-medium text-foreground">8 years · demo data</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </section>
    </DashboardShell>
  );
}
