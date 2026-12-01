export type Specialty = {
  id: string;
  name: string;
  description: string;
  icon: string;
};

export type Doctor = {
  id: string;
  name: string;
  specialtyId: string;
  title: string;
  experienceYears: number;
  consultationFee: number;
  initials: string;
  accent: 'mint' | 'lavender' | 'peach' | 'blue';
};

export type AppointmentStatus = 'BOOKED' | 'COMPLETED' | 'CANCELLED';

export type Appointment = {
  id: string;
  doctorId: string;
  specialtyId: string;
  startAt: string;
  endAt: string;
  status: AppointmentStatus;
};

export type BookingSelection = {
  specialtyId: string | null;
  doctorId: string | null;
  date: string | null;
  time: string | null;
};

export type AppointmentTab = 'upcoming' | 'past' | 'cancelled';
