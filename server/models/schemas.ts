import mongoose, { Schema, Document } from 'mongoose';

// 1. User Schema
export interface IUser {
  id: string;
  name: string;
  phone: string;
  passwordHash: string;
  preferredLanguage: 'hi-IN' | 'en-IN';
  role: 'patient' | 'doctor' | 'admin';
  doctorId?: string;
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

const UserSchema = new Schema<IUser & Document>({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
  passwordHash: { type: String, required: true },
  preferredLanguage: { type: String, enum: ['hi-IN', 'en-IN'], default: 'hi-IN' },
  role: { type: String, enum: ['patient', 'doctor', 'admin'], default: 'patient' },
  doctorId: { type: String },
  approvalStatus: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    default: 'APPROVED',
  },
  createdAt: { type: String, default: () => new Date().toISOString() },
});

// 2. Clinic Schema
export interface IClinic {
  id: string;
  name: string;
  address: string;
  city: string;
  locality: string;
  contactNumber: string;
  isDemo: boolean;
}

const ClinicSchema = new Schema<IClinic & Document>({
  name: { type: String, required: true, trim: true },
  address: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  locality: { type: String, required: true, trim: true },
  contactNumber: { type: String, required: true, trim: true },
  isDemo: { type: Boolean, default: true },
});

// 3. Doctor Schema
export interface ISlot {
  time: string; // e.g., "10:00 AM", "06:30 PM"
  period: 'Morning' | 'Afternoon' | 'Evening';
}

export interface IDoctor {
  id: string;
  name: string;
  phone?: string;
  specialization: string;
  specializationHi: string;
  clinicId: string;
  consultationFee: number;
  availableDays: string[];
  slots: ISlot[];
  experienceYears: number;
  languages: string[];
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt?: string;
}

const DoctorSchema = new Schema<IDoctor & Document>({
  name: { type: String, required: true, trim: true },
  phone: { type: String, trim: true },
  specialization: { type: String, required: true, trim: true },
  specializationHi: { type: String, required: true, trim: true },
  clinicId: { type: String, required: true },
  consultationFee: { type: Number, required: true },
  availableDays: [{ type: String }],
  slots: [
    {
      time: { type: String, required: true },
      period: { type: String, enum: ['Morning', 'Afternoon', 'Evening'], required: true },
    },
  ],
  experienceYears: { type: Number, default: 10 },
  languages: [{ type: String }],
  approvalStatus: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    default: 'APPROVED',
  },
  createdAt: { type: String, default: () => new Date().toISOString() },
});

// 4. Appointment Schema
export interface IAppointment {
  id: string;
  bookingId: string;
  userId?: string;
  patientName: string;
  patientPhone: string;
  clinicId: string;
  clinicName: string;
  clinicLocality: string;
  clinicCity: string;
  doctorId: string;
  doctorName: string;
  specialization: string;
  consultationFee: number;
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string; // e.g., "06:30 PM"
  status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
  bookedVia: 'VOICE' | 'WEB';
  languageUsed: string;
  isDemo: boolean;
  createdAt: string;
}

const AppointmentSchema = new Schema<IAppointment & Document>({
  bookingId: { type: String, required: true, unique: true },
  userId: { type: String },
  patientName: { type: String, required: true, trim: true },
  patientPhone: { type: String, required: true, trim: true },
  clinicId: { type: String, required: true },
  clinicName: { type: String, required: true },
  clinicLocality: { type: String, required: true },
  clinicCity: { type: String, required: true },
  doctorId: { type: String, required: true },
  doctorName: { type: String, required: true },
  specialization: { type: String, required: true },
  consultationFee: { type: Number, required: true },
  appointmentDate: { type: String, required: true },
  appointmentTime: { type: String, required: true },
  status: { type: String, enum: ['CONFIRMED', 'CANCELLED', 'COMPLETED'], default: 'CONFIRMED' },
  bookedVia: { type: String, enum: ['VOICE', 'WEB'], default: 'VOICE' },
  languageUsed: { type: String, default: 'hi-IN' },
  isDemo: { type: Boolean, default: true },
  createdAt: { type: String, default: () => new Date().toISOString() },
});

export const UserModel = mongoose.models.User || mongoose.model<IUser & Document>('User', UserSchema);
export const ClinicModel = mongoose.models.Clinic || mongoose.model<IClinic & Document>('Clinic', ClinicSchema);
export const DoctorModel = mongoose.models.Doctor || mongoose.model<IDoctor & Document>('Doctor', DoctorSchema);
export const AppointmentModel = mongoose.models.Appointment || mongoose.model<IAppointment & Document>('Appointment', AppointmentSchema);
