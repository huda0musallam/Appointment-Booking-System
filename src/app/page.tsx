import Link from 'next/link';
import {
  ArrowRight,
  Baby,
  Bone,
  Brain,
  CalendarDays,
  Check,
  Clock3,
  Eye,
  HeartPulse,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

const specialties: { name: string; description: string; icon: LucideIcon }[] = [
  { name: 'Cardiology', description: 'Heart and circulation care', icon: HeartPulse },
  { name: 'Dermatology', description: 'Skin health and care', icon: Sparkles },
  { name: 'Orthopedics', description: 'Bones, joints and movement', icon: Bone },
  { name: 'Neurology', description: 'Brain and nervous system', icon: Brain },
  { name: 'Pediatrics', description: 'Care for growing families', icon: Baby },
  { name: 'Ophthalmology', description: 'Eye health and vision', icon: Eye },
];

const doctors = [
  { name: 'Dr. Maya Chen', specialty: 'Cardiology', experience: '8 years', initials: 'MC' },
  { name: 'Dr. Noah Williams', specialty: 'Orthopedics', experience: '11 years', initials: 'NW' },
  { name: 'Dr. Sofia Patel', specialty: 'Pediatrics', experience: '6 years', initials: 'SP' },
];

const steps = [
  {
    number: '01',
    title: 'Choose a specialty',
    text: 'Start with the kind of care you are looking for.',
  },
  {
    number: '02',
    title: 'Find a clinician',
    text: 'Review clinician profiles and choose who feels right.',
  },
  { number: '03', title: 'Pick a time', text: 'Choose a convenient 15-minute appointment slot.' },
];

const benefits = [
  {
    icon: Clock3,
    title: 'Clear, simple scheduling',
    text: 'A focused flow helps you understand each step before you book.',
  },
  {
    icon: ShieldCheck,
    title: 'Thoughtful by design',
    text: 'A calm, accessible experience that keeps important details easy to find.',
  },
  {
    icon: CalendarDays,
    title: 'Your time matters',
    text: 'Short appointment slots make planning your day more straightforward.',
  },
];

export default function Home() {
  return (
    <main>
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-gutter py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-24">
        <div className="max-w-2xl">
          <Badge variant="secondary" className="mb-6 gap-2 rounded-md px-3 py-1.5">
            <HeartPulse size={16} aria-hidden="true" />
            Care made simple
          </Badge>
          <h1 className="max-w-xl text-[2rem] leading-tight font-bold tracking-tight text-foreground sm:text-[2.75rem]">
            Your health,
            <br />
            your priority.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg">
            Find the right care with a calmer way to explore specialties, meet clinicians, and plan
            your next appointment.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="#specialties"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Explore specialties
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link
              href="#doctors"
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Meet our clinicians
            </Link>
          </div>
          <p className="mt-4 text-xs leading-5 text-muted-foreground">
            This preview uses illustrative content only. Booking is not connected yet.
          </p>
        </div>

        <div
          className="relative mx-auto w-full max-w-lg rounded-2xl bg-gradient-to-br from-brand-lavender/35 via-accent to-brand-aqua/30 p-5 sm:p-8"
          aria-label="Illustration of a simple appointment planning flow"
          role="img"
        >
          <div className="rounded-xl border border-border/70 bg-card p-5 shadow-floating sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-foreground">A clearer path to care</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  A few simple steps, all in one place
                </p>
              </div>
              <span className="flex size-11 items-center justify-center rounded-lg bg-accent text-primary">
                <CalendarDays size={22} aria-hidden="true" />
              </span>
            </div>
            <div className="mt-7 space-y-3">
              {['Choose a specialty', 'Meet a clinician', 'Plan a visit'].map((item, index) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-lg border border-border bg-background p-3"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                    {index + 1}
                  </span>
                  <span className="flex-1 text-sm font-medium text-foreground">{item}</span>
                  <Check size={17} className="text-brand-teal" aria-hidden="true" />
                </div>
              ))}
            </div>
            <div className="mt-5 flex items-center gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
              <Clock3 size={15} aria-hidden="true" />
              15-minute appointment slots
            </div>
          </div>
          <span className="pointer-events-none absolute -right-2 -top-3 size-8 rounded-full bg-brand-aqua/70 blur-sm" />
        </div>
      </section>

      <section id="specialties" className="scroll-mt-20 bg-muted/60 py-section">
        <div className="mx-auto max-w-7xl px-gutter sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-primary">Explore care</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Care for what matters
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-muted-foreground">
              Browse example specialties to see how Cura can help you find a starting point.
            </p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {specialties.map(({ name, description, icon: Icon }) => (
              <Card key={name} className="transition-colors hover:border-brand-aqua">
                <CardContent padding="compact" className="flex items-start gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-semibold text-card-foreground">{name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{description}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="doctors" className="scroll-mt-20 py-section">
        <div className="mx-auto max-w-7xl px-gutter sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-primary">Featured doctors</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Meet the clinicians
              </h2>
            </div>
            <Badge variant="outline" className="w-fit rounded-md">
              Example profiles · not real clinicians
            </Badge>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {doctors.map((doctor) => (
              <Card key={doctor.name}>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <span className="flex size-14 items-center justify-center rounded-full bg-secondary text-base font-semibold text-secondary-foreground">
                      {doctor.initials}
                    </span>
                    <div>
                      <h3 className="font-semibold text-card-foreground">{doctor.name}</h3>
                      <p className="mt-1 text-sm text-primary">{doctor.specialty}</p>
                    </div>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-sm">
                    <span className="text-muted-foreground">Experience</span>
                    <span className="font-medium text-foreground">{doctor.experience}</span>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Illustrative demo profile. Details are not verified.
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-accent/50 py-section">
        <div className="mx-auto max-w-7xl px-gutter sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold text-primary">How it works</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              A simpler way to plan your care
            </h2>
          </div>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {steps.map((step) => (
              <li key={step.number}>
                <Card className="h-full">
                  <CardContent>
                    <span className="text-sm font-bold tabular-nums text-brand-teal">
                      {step.number}
                    </span>
                    <h3 className="mt-4 font-semibold text-card-foreground">{step.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.text}</p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="why-cura" className="scroll-mt-20 py-section">
        <div className="mx-auto max-w-7xl px-gutter sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <div>
              <p className="text-sm font-semibold text-primary">Why Cura</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Less friction. More focus on you.
              </h2>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                Cura is designed to make the steps around finding care feel more considered and
                easier to understand.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {benefits.map(({ icon: Icon, title, text }) => (
                <Card key={title}>
                  <CardContent padding="compact">
                    <Icon size={21} className="text-primary" aria-hidden="true" />
                    <h3 className="mt-4 text-sm font-semibold text-card-foreground">{title}</h3>
                    <p className="mt-2 text-xs leading-5 text-muted-foreground">{text}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="px-gutter pb-12 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 rounded-xl bg-primary px-6 py-8 text-primary-foreground sm:flex-row sm:items-center sm:px-10">
          <div>
            <h2 className="text-xl font-bold sm:text-2xl">Ready to explore your care options?</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 opacity-85">
              Start with a specialty. Booking and clinician data will be connected when the
              corresponding services are ready.
            </p>
          </div>
          <Link
            href="#specialties"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-md bg-primary-foreground px-5 text-sm font-semibold text-primary transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
          >
            Browse specialties
          </Link>
        </div>
      </section>
    </main>
  );
}
