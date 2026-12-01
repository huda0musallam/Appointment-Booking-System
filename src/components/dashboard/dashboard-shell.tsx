import Link from 'next/link';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export type DashboardNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

type DashboardShellProps = {
  role: 'Doctor' | 'Admin';
  name: string;
  navItems: DashboardNavItem[];
  children: ReactNode;
  showDemoNotice?: boolean;
};

export function DashboardShell({
  role,
  name,
  navItems,
  children,
  showDemoNotice = true,
}: DashboardShellProps) {
  return (
    <main className="min-h-full bg-muted/40">
      <div className="mx-auto max-w-7xl px-gutter py-8 sm:px-6 lg:px-8">
        {showDemoNotice && (
          <div
            className="mb-6 flex items-start gap-3 rounded-md border border-brand-aqua/50 bg-accent px-4 py-3 text-sm text-accent-foreground"
            role="note"
          >
            <Badge variant="outline" className="shrink-0 rounded-sm border-current">
              DEMO
            </Badge>
            <p>
              Example data only. This {role.toLowerCase()} preview is not protected by role-based
              access or connected to a backend; changes are not saved.
            </p>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <aside className="self-start rounded-md border border-border bg-sidebar p-3 lg:sticky lg:top-6">
            <div className="mb-3 hidden px-3 pt-2 lg:block">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {role} workspace
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-sidebar-foreground">{name}</p>
            </div>
            <nav aria-label={`${role} dashboard`} className="flex flex-wrap gap-1 lg:flex-col">
              {navItems.map(({ href, label, icon: Icon }, index) => (
                <a
                  key={href}
                  href={href}
                  aria-current={index === 0 ? 'page' : undefined}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring ${
                    index === 0
                      ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                      : 'text-sidebar-foreground hover:bg-sidebar-accent'
                  }`}
                >
                  <Icon size={17} aria-hidden="true" />
                  {label}
                </a>
              ))}
            </nav>
            <Link
              href="/"
              className="mt-4 inline-flex px-3 text-xs font-medium text-muted-foreground hover:text-foreground lg:block"
            >
              Return to Cura
            </Link>
          </aside>
          <div className="min-w-0 space-y-6">{children}</div>
        </div>
      </div>
    </main>
  );
}

type DashboardMetricProps = {
  label: string;
  value: string;
  note: string;
  icon: LucideIcon;
};

export function DashboardMetric({ label, value, note, icon: Icon }: DashboardMetricProps) {
  return (
    <div className="rounded-md border border-border bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-card-foreground">{value}</p>
        </div>
        <span className="flex size-10 items-center justify-center rounded-md bg-accent text-primary">
          <Icon size={20} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}
