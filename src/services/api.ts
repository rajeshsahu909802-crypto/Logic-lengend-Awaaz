import axios from 'axios';
import { SupportedLanguage } from '../voice/speechProviders.ts';

let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (inMemoryAuthToken) {
    config.headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return config;
});

export interface DoctorSlot {
  time: string;
  period: 'Morning' | 'Afternoon' | 'Evening';
  isAvailable?: boolean;
}

export interface DoctorInfo {
  id: string;
  name: string;
  phone?: string;
  specialization: string;
  specializationHi: string;
  clinicId: string;
  clinicName?: string;
  clinicLocality?: string;
  clinicCity?: string;
  clinicAddress?: string;
  consultationFee: number;
  availableDays: string[];
  slots: DoctorSlot[];
  experienceYears: number;
  languages: string[];
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt?: string;
}

export interface ClinicInfo {
  id: string;
  name: string;
  address: string;
  city: string;
  locality: string;
  contactNumber: string;
  isDemo: boolean;
  doctors: DoctorInfo[];
}

export interface AppointmentInfo {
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
  appointmentDate: string;
  appointmentTime: string;
  status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
  bookedVia: 'VOICE' | 'WEB';
  languageUsed: string;
  isDemo: boolean;
  createdAt: string;
}

export interface BookingDraftContext {
  intent?: string;
  specialization?: string | null;
  location?: string | null;
  date?: string | null;
  time_preference?: string | null;
  selectedClinicId?: string | null;
  selectedDoctorId?: string | null;
  selectedTimeSlot?: string | null;
  patientName?: string | null;
  patientPhone?: string | null;
}

export interface ConversationAPIResponse {
  intent: string;
  specialization: string | null;
  location: string | null;
  date: string | null;
  time_preference: string | null;
  selectedClinicId: string | null;
  selectedDoctorId: string | null;
  selectedTimeSlot: string | null;
  patientName: string | null;
  patientPhone: string | null;
  missing_fields: string[];
  requires_confirmation: boolean;
  ready_to_book: boolean;
  is_emergency: boolean;
  assistant_reply: string;
  engine_mode: 'GEMINI_AI' | 'DETERMINISTIC_FALLBACK';
  matched_candidates?: Array<{
    clinicId: string;
    clinicName: string;
    locality: string;
    city: string;
    doctorId: string;
    doctorName: string;
    specialization: string;
    consultationFee: number;
    availableSlots: string[];
  }>;
}

export const awaazApi = {
  // Conversation AI
  async sendVoiceMessage(params: {
    message: string;
    language: SupportedLanguage;
    context: BookingDraftContext;
    history: Array<{ role: 'user' | 'assistant'; text: string }>;
  }): Promise<ConversationAPIResponse> {
    const res = await apiClient.post<ConversationAPIResponse>('/ai/conversation', params);
    return res.data;
  },

  // Clinics & Doctors
  async fetchClinics(params?: {
    city?: string;
    locality?: string;
    specialization?: string;
    search?: string;
  }): Promise<ClinicInfo[]> {
    const res = await apiClient.get<{ clinics: ClinicInfo[] }>('/clinics', { params });
    return res.data.clinics;
  },

  async fetchDoctorSlots(doctorId: string, date: string): Promise<DoctorSlot[]> {
    const res = await apiClient.get<{ slots: DoctorSlot[] }>(`/doctors/${doctorId}/slots`, {
      params: { date },
    });
    return res.data.slots;
  },

  // Appointments
  async createAppointment(payload: {
    clinicId: string;
    doctorId: string;
    appointmentDate: string;
    appointmentTime: string;
    patientName: string;
    patientPhone: string;
    bookedVia: 'VOICE' | 'WEB';
    languageUsed: string;
  }): Promise<AppointmentInfo> {
    const res = await apiClient.post<{ appointment: AppointmentInfo }>('/appointments', payload);
    return res.data.appointment;
  },

  async fetchMyAppointments(phone?: string): Promise<AppointmentInfo[]> {
    const res = await apiClient.get<{ appointments: AppointmentInfo[] }>('/appointments/my', {
      params: phone ? { phone } : undefined,
    });
    return res.data.appointments;
  },

  async cancelAppointment(idOrBookingId: string): Promise<AppointmentInfo> {
    const res = await apiClient.patch<{ appointment: AppointmentInfo }>(
      `/appointments/${idOrBookingId}/cancel`
    );
    return res.data.appointment;
  },

  // Auth & Admin
  async checkAdminBootstrap(): Promise<{ adminBootstrapped: boolean; hasEnvPasscode: boolean }> {
    const res = await apiClient.get('/auth/bootstrap-status');
    return res.data;
  },

  async claimFirstRunAdmin(payload: { name: string; phone: string; password: string }) {
    const res = await apiClient.post('/auth/bootstrap-admin', payload);
    return res.data;
  },

  async login(payload: { phone: string; password: string }) {
    const res = await apiClient.post('/auth/login', payload);
    return res.data;
  },

  async register(payload: {
    name: string;
    phone: string;
    password: string;
    preferredLanguage: SupportedLanguage;
  }) {
    const res = await apiClient.post('/auth/register', payload);
    return res.data;
  },

  async fetchAdminDashboard() {
    const res = await apiClient.get('/admin/dashboard');
    return res.data;
  },

  async addAdminClinic(payload: {
    name: string;
    address: string;
    city: string;
    locality: string;
    contactNumber: string;
  }) {
    const res = await apiClient.post('/admin/clinics', payload);
    return res.data.clinic;
  },

  async deleteAdminClinic(id: string) {
    const res = await apiClient.delete(`/admin/clinics/${id}`);
    return res.data;
  },

  async addAdminDoctor(payload: {
    name: string;
    specialization: string;
    specializationHi: string;
    clinicId: string;
    consultationFee: number;
    experienceYears: number;
  }) {
    const res = await apiClient.post('/admin/doctors', payload);
    return res.data.doctor;
  },

  async updateAdminDoctorSlots(doctorId: string, slots: DoctorSlot[]) {
    const res = await apiClient.put(`/admin/doctors/${doctorId}/slots`, { slots });
    return res.data.doctor;
  },

  async updateAdminAppointmentStatus(
    id: string,
    status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED'
  ) {
    const res = await apiClient.patch(`/admin/appointments/${id}/status`, { status });
    return res.data.appointment;
  },

  async updateAdminDoctorApproval(
    doctorId: string,
    approvalStatus: 'APPROVED' | 'REJECTED'
  ): Promise<DoctorInfo> {
    const res = await apiClient.patch<{ doctor: DoctorInfo }>(
      `/admin/doctors/${doctorId}/approval`,
      { approvalStatus }
    );
    return res.data.doctor;
  },

  // Doctor Portal
  async registerDoctor(payload: {
    name: string;
    phone: string;
    password: string;
    specialization: string;
    specializationHi: string;
    clinicId: string;
    consultationFee: number;
    experienceYears: number;
  }): Promise<{
    pendingApproval: boolean;
    approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
    phone: string;
    doctor: DoctorInfo;
    message: string;
  }> {
    const res = await apiClient.post('/auth/register-doctor', payload);
    return res.data;
  },

  async checkDoctorApprovalStatus(phone: string): Promise<{
    name: string;
    phone: string;
    approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
    doctor: DoctorInfo | null;
  }> {
    const res = await apiClient.get('/auth/doctor-status', { params: { phone } });
    return res.data;
  },

  async fetchDoctorPortalMe(): Promise<{ doctor: DoctorInfo; appointments: AppointmentInfo[] }> {
    const res = await apiClient.get<{ doctor: DoctorInfo; appointments: AppointmentInfo[] }>(
      '/doctor/me'
    );
    return res.data;
  },

  async updateDoctorPortalSlots(slots: DoctorSlot[], doctorId?: string): Promise<DoctorInfo> {
    const res = await apiClient.put<{ doctor: DoctorInfo }>('/doctor/slots', {
      slots,
      doctorId,
    });
    return res.data.doctor;
  },

  async updateDoctorPortalProfile(payload: {
    consultationFee?: number;
    experienceYears?: number;
    availableDays?: string[];
    doctorId?: string;
  }): Promise<DoctorInfo> {
    const res = await apiClient.put<{ doctor: DoctorInfo }>('/doctor/profile', payload);
    return res.data.doctor;
  },

  async updateDoctorAppointmentStatus(
    id: string,
    status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED'
  ): Promise<AppointmentInfo> {
    const res = await apiClient.patch<{ appointment: AppointmentInfo }>(
      `/doctor/appointments/${id}/status`,
      { status }
    );
    return res.data.appointment;
  },
};

