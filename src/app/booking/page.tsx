import Link from 'next/link';
import { BookingWizard } from '@/components/booking/booking-wizard';

export default function BookingPage() {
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
          <Link
            href="/patient/appointments"
            className="text-sm font-medium text-[#526C70] hover:text-[#005B5B] dark:text-[#ADC2C5] dark:hover:text-[#69C3C5]"
          >
            My appointments
          </Link>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold text-[#00999F]">BOOK AN APPOINTMENT</p>
          <h1 className="text-3xl font-bold tracking-tight">Care that fits your schedule</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#526C70] dark:text-[#ADC2C5]">
            Choose a specialist and a time that works for you. Your visit is confirmed instantly.
          </p>
        </div>
        <BookingWizard />
        <p className="mt-8 text-center text-xs text-[#526C70] dark:text-[#ADC2C5]">
          Demo experience · Appointment availability is sample data
        </p>
      </div>
    </main>
  );
}
