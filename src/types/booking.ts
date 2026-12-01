export type Specialty = {
  id: string;
  name: string;
  description: string | null;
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

export type DoctorAppointment = {
  id: string;
  startAt: string;
  endAt: string;
  status: AppointmentStatus;
  patient: { id: string; name: string; phone: string | null };
};

export type Slot = {
  startAt: string;
  endAt: string;
  time: string;
};

export type AppointmentDoctor = {
  id: string;
  name: string;
  consultationFee: number;
  specialization: { id: string; name: string };
};

export type Appointment = {
  id: string;
  doctorId: string;
  startAt: string;
  endAt: string;
  status: AppointmentStatus;
  canCancel: boolean;
  doctor: AppointmentDoctor;
};

export type BookingSelection = {
  specialtyId: string | null;
  doctorId: string | null;
  date: string | null;
  time: string | null;
};

export type AppointmentTab = 'upcoming' | 'past' | 'cancelled';
