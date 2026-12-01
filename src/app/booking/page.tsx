import { BookingWizard } from '@/components/booking/booking-wizard';

export default function BookingPage() {
  return (
    <main className="min-h-screen bg-[#F7FAFA] text-[#243B40] dark:bg-[#101C20] dark:text-[#E8F2F2]">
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
          Appointments are confirmed through the clinic booking service.
        </p>
      </div>
    </main>
  );
}
