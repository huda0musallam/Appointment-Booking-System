import {
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardList,
  Stethoscope,
  UsersRound,
} from 'lucide-react';
import { DashboardMetric, DashboardShell } from '@/components/dashboard/dashboard-shell';
import { demoAppointments, demoDoctors, demoUsers } from '@/components/dashboard/demo-data';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

const navigation = [
  { label: 'Overview', href: '#overview', icon: ChartNoAxesCombined },
  { label: 'Users', href: '#users', icon: UsersRound },
  { label: 'Doctors', href: '#doctors', icon: Stethoscope },
  { label: 'Appointments', href: '#appointments', icon: CalendarDays },
];

function SectionHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
      <div>
        <h2 className="font-semibold text-card-foreground">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <Badge variant="outline" className="rounded-sm">
        Read-only demo
      </Badge>
    </div>
  );
}

export function AdminDashboard() {
  return (
    <DashboardShell role="Admin" name="Cura Administrator" navItems={navigation}>
      <section id="overview" className="scroll-mt-6">
        <p className="text-sm font-medium text-primary">Administration</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Clinic overview
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Example dashboard figures only. No clinic records are loaded.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashboardMetric label="Users" value="128" note="Illustrative total" icon={UsersRound} />
          <DashboardMetric
            label="Doctors"
            value="12"
            note="Illustrative total"
            icon={Stethoscope}
          />
          <DashboardMetric
            label="Appointments"
            value="46"
            note="Illustrative total"
            icon={CalendarDays}
          />
          <DashboardMetric
            label="Booked today"
            value="8"
            note="Illustrative count"
            icon={ClipboardList}
          />
        </div>
      </section>

      <section id="users" className="scroll-mt-6">
        <Card>
          <CardContent padding="none">
            <SectionHeading
              title="Users management"
              description="Sample users · changes are not available in this preview"
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-muted/70 text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Name
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Email
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Role
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {demoUsers.map((user) => (
                    <tr key={user.email}>
                      <td className="px-5 py-4 font-medium text-card-foreground">{user.name}</td>
                      <td className="px-5 py-4 text-muted-foreground">{user.email}</td>
                      <td className="px-5 py-4 text-muted-foreground">{user.role}</td>
                      <td className="px-5 py-4">
                        <Badge variant="success" className="rounded-sm">
                          {user.status}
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

      <section id="doctors" className="scroll-mt-6">
        <Card>
          <CardContent padding="none">
            <SectionHeading
              title="Doctors management"
              description="Sample clinician directory · read-only"
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-muted/70 text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Doctor
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Specialty
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Experience
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {demoDoctors.map((doctor) => (
                    <tr key={doctor.name}>
                      <td className="px-5 py-4 font-medium text-card-foreground">{doctor.name}</td>
                      <td className="px-5 py-4 text-muted-foreground">{doctor.specialty}</td>
                      <td className="px-5 py-4 text-muted-foreground">{doctor.experience}</td>
                      <td className="px-5 py-4">
                        <Badge
                          variant={doctor.status === 'Active' ? 'success' : 'secondary'}
                          className="rounded-sm"
                        >
                          {doctor.status}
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

      <section id="appointments" className="scroll-mt-6">
        <Card>
          <CardContent padding="none">
            <SectionHeading
              title="Appointments management"
              description="Sample schedule · no patient records loaded"
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-muted/70 text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Patient
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Doctor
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
                  {demoAppointments.map((appointment) => (
                    <tr key={appointment.id}>
                      <td className="px-5 py-4 font-medium text-card-foreground">
                        {appointment.patient}
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">{appointment.doctor}</td>
                      <td className="px-5 py-4 text-muted-foreground">
                        {appointment.date} ·{' '}
                        <span className="tabular-nums">{appointment.time}</span>
                      </td>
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
    </DashboardShell>
  );
}
