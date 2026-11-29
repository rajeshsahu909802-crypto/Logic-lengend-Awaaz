import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import {
  IUser,
  IClinic,
  IDoctor,
  IAppointment,
  UserModel,
  ClinicModel,
  DoctorModel,
  AppointmentModel,
} from '../models/schemas.ts';

interface DatabaseState {
  users: IUser[];
  clinics: IClinic[];
  doctors: IDoctor[];
  appointments: IAppointment[];
  adminSetupClaimed: boolean;
}

const DB_FILE_PATH = path.resolve(process.cwd(), 'server', 'data', 'awaaz_db.json');

// Helper to get tomorrow's date string in YYYY-MM-DD
export function getTomorrowDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

export function getTodayDateStr(): string {
  return new Date().toISOString().split('T')[0];
}

const INITIAL_CLINICS: IClinic[] = [
  {
    id: 'clinic-1',
    name: 'Arogya Jan Seva Clinic (DEMO)',
    address: 'Plot 42, Scheme No. 54, Near Mangal City, Vijay Nagar',
    city: 'Indore',
    locality: 'Vijay Nagar',
    contactNumber: '+91 731-2550101',
    isDemo: true,
  },
  {
    id: 'clinic-2',
    name: 'Narmada Family Care Center (DEMO)',
    address: '18, Chappan Dukan Road, New Palasia',
    city: 'Indore',
    locality: 'Palasia',
    contactNumber: '+91 731-2550204',
    isDemo: true,
  },
  {
    id: 'clinic-3',
    name: 'Malwa Heart & Chest Polyclinic (DEMO)',
    address: '104, Sapna Sangeeta Road, Bhanwarkuan',
    city: 'Indore',
    locality: 'Bhawarkua',
    contactNumber: '+91 731-2550309',
    isDemo: true,
  },
  {
    id: 'clinic-4',
    name: 'Swasthya Matru & Shishu Kendra (DEMO)',
    address: '7, जवाहर मार्ग, Near Rajwada Circle',
    city: 'Indore',
    locality: 'Rajwada',
    contactNumber: '+91 731-2550412',
    isDemo: true,
  },
  {
    id: 'clinic-5',
    name: 'Bhopal Lakeview Multispeciality Clinic (DEMO)',
    address: 'E-3/48, 10 Number Market, Arera Colony',
    city: 'Bhopal',
    locality: 'MP Nagar',
    contactNumber: '+91 755-2440198',
    isDemo: true,
  },
  {
    id: 'clinic-6',
    name: 'Ujjain Avantika Rural Health Hub (DEMO)',
    address: '12, Freeganj Main Road, Near Clock Tower',
    city: 'Ujjain',
    locality: 'Freeganj',
    contactNumber: '+91 734-2510876',
    isDemo: true,
  },
  {
    id: 'clinic-7',
    name: 'Mahakaushal Jabalpur City Polyclinic (DEMO)',
    address: '24, Civic Center, Near Madhatal, Napier Town',
    city: 'Jabalpur',
    locality: 'Napier Town',
    contactNumber: '+91 761-2401122',
    isDemo: true,
  },
  {
    id: 'clinic-8',
    name: 'Narmada Wright Town Care Clinic (DEMO)',
    address: '88, Russell Chowk Road, Wright Town',
    city: 'Jabalpur',
    locality: 'Wright Town',
    contactNumber: '+91 761-2405589',
    isDemo: true,
  },
  {
    id: 'clinic-9',
    name: 'Chambal Scindia Seva Kendra (DEMO)',
    address: '15, City Center, Near MLB Colony, Lashkar',
    city: 'Gwalior',
    locality: 'Lashkar',
    contactNumber: '+91 751-2340911',
    isDemo: true,
  },
  {
    id: 'clinic-10',
    name: 'Vindhya Super Speciality Polyclinic (DEMO)',
    address: '31, Sirmour Chowk, Civil Lines',
    city: 'Rewa',
    locality: 'Civil Lines',
    contactNumber: '+91 7662-254108',
    isDemo: true,
  },
  {
    id: 'clinic-11',
    name: 'Bundelkhand Jan Arogya Clinic (DEMO)',
    address: '9, Makronia Square, Near University Road',
    city: 'Sagar',
    locality: 'Makronia',
    contactNumber: '+91 7582-231409',
    isDemo: true,
  },
  {
    id: 'clinic-12',
    name: 'Malwa Ratlam Heritage Health Center (DEMO)',
    address: '45, Station Road, Do Batti Square',
    city: 'Ratlam',
    locality: 'Station Road',
    contactNumber: '+91 7412-238901',
    isDemo: true,
  },
  {
    id: 'clinic-13',
    name: 'Chamunda Dewas Family Care (DEMO)',
    address: '19, AB Road, Near Ramashray Square',
    city: 'Dewas',
    locality: 'AB Road',
    contactNumber: '+91 7272-225401',
    isDemo: true,
  },
  {
    id: 'clinic-14',
    name: 'Baghelkhand Satna Community Clinic (DEMO)',
    address: '62, Rewa Road, Semariya Chowk',
    city: 'Satna',
    locality: 'Semariya Chowk',
    contactNumber: '+91 7672-229812',
    isDemo: true,
  },
  {
    id: 'clinic-15',
    name: 'Satpura Chhindwara Medical Center (DEMO)',
    address: '14, Parasia Road, Near Fawara Chowk',
    city: 'Chhindwara',
    locality: 'Parasia Road',
    contactNumber: '+91 7162-243310',
    isDemo: true,
  },
];

const INITIAL_DOCTORS: IDoctor[] = [
  {
    id: 'doc-1',
    name: 'Dr. Rajeshwar Sharma',
    specialization: 'General Physician',
    specializationHi: 'जनरल फिजिशियन (सामान्य रोग विशेषज्ञ)',
    clinicId: 'clinic-1',
    consultationFee: 300,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    slots: [
      { time: '10:00 AM', period: 'Morning' },
      { time: '11:30 AM', period: 'Morning' },
      { time: '05:00 PM', period: 'Evening' },
      { time: '06:30 PM', period: 'Evening' },
      { time: '07:30 PM', period: 'Evening' },
    ],
    experienceYears: 18,
    languages: ['Hindi', 'English', 'Malwi'],
  },
  {
    id: 'doc-2',
    name: 'Dr. Sunita Verma',
    specialization: 'Pediatrician',
    specializationHi: 'बाल रोग विशेषज्ञ (बच्चों के डॉक्टर)',
    clinicId: 'clinic-1',
    consultationFee: 400,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    slots: [
      { time: '10:30 AM', period: 'Morning' },
      { time: '12:00 PM', period: 'Afternoon' },
      { time: '05:30 PM', period: 'Evening' },
      { time: '06:30 PM', period: 'Evening' },
    ],
    experienceYears: 14,
    languages: ['Hindi', 'English'],
  },
  {
    id: 'doc-3',
    name: 'Dr. Anil Kulkarni',
    specialization: 'General Physician',
    specializationHi: 'जनरल फिजिशियन (सामान्य रोग विशेषज्ञ)',
    clinicId: 'clinic-2',
    consultationFee: 350,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    slots: [
      { time: '09:30 AM', period: 'Morning' },
      { time: '11:00 AM', period: 'Morning' },
      { time: '04:30 PM', period: 'Evening' },
      { time: '06:00 PM', period: 'Evening' },
      { time: '07:00 PM', period: 'Evening' },
    ],
    experienceYears: 22,
    languages: ['Hindi', 'English', 'Marathi'],
  },
  {
    id: 'doc-4',
    name: 'Dr. Vivek Deshmukh',
    specialization: 'Cardiologist',
    specializationHi: 'हृदय रोग विशेषज्ञ (कार्डियोलॉजिस्ट)',
    clinicId: 'clinic-3',
    consultationFee: 600,
    availableDays: ['Mon', 'Wed', 'Fri', 'Sat'],
    slots: [
      { time: '11:00 AM', period: 'Morning' },
      { time: '02:00 PM', period: 'Afternoon' },
      { time: '06:30 PM', period: 'Evening' },
      { time: '08:00 PM', period: 'Evening' },
    ],
    experienceYears: 16,
    languages: ['Hindi', 'English'],
  },
  {
    id: 'doc-5',
    name: 'Dr. Meenakshi Joshi',
    specialization: 'Gynecologist',
    specializationHi: 'स्त्री एवं प्रसूति रोग विशेषज्ञ',
    clinicId: 'clinic-4',
    consultationFee: 450,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    slots: [
      { time: '10:00 AM', period: 'Morning' },
      { time: '01:00 PM', period: 'Afternoon' },
      { time: '05:30 PM', period: 'Evening' },
      { time: '06:30 PM', period: 'Evening' },
    ],
    experienceYears: 19,
    languages: ['Hindi', 'English'],
  },
  {
    id: 'doc-6',
    name: 'Dr. Pradeep Chouhan',
    specialization: 'Orthopedic',
    specializationHi: 'हड्डी एवं जोड़ रोग विशेषज्ञ',
    clinicId: 'clinic-5',
    consultationFee: 500,
    availableDays: ['Mon', 'Tue', 'Thu', 'Fri', 'Sat'],
    slots: [
      { time: '10:30 AM', period: 'Morning' },
      { time: '04:00 PM', period: 'Afternoon' },
      { time: '06:30 PM', period: 'Evening' },
      { time: '07:30 PM', period: 'Evening' },
    ],
    experienceYears: 15,
    languages: ['Hindi', 'English'],
  },
  {
    id: 'doc-7',
    name: 'Dr. Kavita Patidar',
    specialization: 'General Physician',
    specializationHi: 'जनरल फिजिशियन (सामान्य रोग विशेषज्ञ)',
    clinicId: 'clinic-6',
    consultationFee: 250,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    slots: [
      { time: '09:00 AM', period: 'Morning' },
      { time: '11:00 AM', period: 'Morning' },
      { time: '05:00 PM', period: 'Evening' },
      { time: '06:30 PM', period: 'Evening' },
    ],
    experienceYears: 12,
    languages: ['Hindi', 'Malwi', 'English'],
  },
  {
    id: 'doc-8',
    name: 'Dr. Alok Dubey',
    specialization: 'General Physician',
    specializationHi: 'जनरल फिजिशियन (सामान्य रोग विशेषज्ञ)',
    clinicId: 'clinic-7',
    consultationFee: 300,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    slots: [
      { time: '10:00 AM', period: 'Morning' },
      { time: '11:30 AM', period: 'Morning' },
      { time: '05:30 PM', period: 'Evening' },
      { time: '06:30 PM', period: 'Evening' },
      { time: '07:30 PM', period: 'Evening' },
    ],
    experienceYears: 20,
    languages: ['Hindi', 'Bagheli', 'English'],
  },
  {
    id: 'doc-9',
    name: 'Dr. Rashmi Tiwari',
    specialization: 'Cardiologist',
    specializationHi: 'हृदय रोग विशेषज्ञ (कार्डियोलॉजिस्ट)',
    clinicId: 'clinic-8',
    consultationFee: 550,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    slots: [
      { time: '10:30 AM', period: 'Morning' },
      { time: '01:30 PM', period: 'Afternoon' },
      { time: '06:00 PM', period: 'Evening' },
      { time: '06:30 PM', period: 'Evening' },
    ],
    experienceYears: 17,
    languages: ['Hindi', 'English'],
  },
  {
    id: 'doc-10',
    name: 'Dr. Harshvardhan Tomar',
    specialization: 'General Physician',
    specializationHi: 'जनरल फिजिशियन (सामान्य रोग विशेषज्ञ)',
    clinicId: 'clinic-9',
    consultationFee: 300,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    slots: [
      { time: '09:30 AM', period: 'Morning' },
      { time: '11:00 AM', period: 'Morning' },
      { time: '05:00 PM', period: 'Evening' },
      { time: '06:30 PM', period: 'Evening' },
    ],
    experienceYears: 15,
    languages: ['Hindi', 'Bundeli', 'English'],
  },
  {
    id: 'doc-11',
    name: 'Dr. Mahendra Pratap Singh',
    specialization: 'Pediatrician',
    specializationHi: 'बाल रोग विशेषज्ञ (बच्चों के डॉक्टर)',
    clinicId: 'clinic-10',
    consultationFee: 350,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    slots: [
      { time: '10:00 AM', period: 'Morning' },
      { time: '12:00 PM', period: 'Afternoon' },
      { time: '05:00 PM', period: 'Evening' },
      { time: '06:30 PM', period: 'Evening' },
    ],
    experienceYears: 14,
    languages: ['Hindi', 'Bagheli', 'English'],
  },
  {
    id: 'doc-12',
    name: 'Dr. Archana Bundela',
    specialization: 'Gynecologist',
    specializationHi: 'स्त्री एवं प्रसूति रोग विशेषज्ञ',
    clinicId: 'clinic-11',
    consultationFee: 400,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    slots: [
      { time: '10:00 AM', period: 'Morning' },
      { time: '01:00 PM', period: 'Afternoon' },
      { time: '05:30 PM', period: 'Evening' },
      { time: '06:30 PM', period: 'Evening' },
    ],
    experienceYears: 16,
    languages: ['Hindi', 'Bundeli', 'English'],
  },
  {
    id: 'doc-13',
    name: 'Dr. Dilip Kothari',
    specialization: 'Orthopedic',
    specializationHi: 'हड्डी एवं जोड़ रोग विशेषज्ञ',
    clinicId: 'clinic-12',
    consultationFee: 450,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    slots: [
      { time: '10:00 AM', period: 'Morning' },
      { time: '11:30 AM', period: 'Morning' },
      { time: '05:00 PM', period: 'Evening' },
      { time: '06:30 PM', period: 'Evening' },
    ],
    experienceYears: 21,
    languages: ['Hindi', 'Malwi', 'English'],
  },
  {
    id: 'doc-14',
    name: 'Dr. जितेंद्र सोलंकी (Dr. Jitendra Solanki)',
    specialization: 'General Physician',
    specializationHi: 'जनरल फिजिशियन (सामान्य रोग विशेषज्ञ)',
    clinicId: 'clinic-13',
    consultationFee: 250,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    slots: [
      { time: '09:30 AM', period: 'Morning' },
      { time: '11:30 AM', period: 'Morning' },
      { time: '05:30 PM', period: 'Evening' },
      { time: '06:30 PM', period: 'Evening' },
    ],
    experienceYears: 13,
    languages: ['Hindi', 'Malwi', 'English'],
  },
  {
    id: 'doc-15',
    name: 'Dr. Satish Mishra',
    specialization: 'General Physician',
    specializationHi: 'जनरल फिजिशियन (सामान्य रोग विशेषज्ञ)',
    clinicId: 'clinic-14',
    consultationFee: 300,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    slots: [
      { time: '10:00 AM', period: 'Morning' },
      { time: '12:00 PM', period: 'Afternoon' },
      { time: '05:00 PM', period: 'Evening' },
      { time: '06:30 PM', period: 'Evening' },
    ],
    experienceYears: 15,
    languages: ['Hindi', 'Bagheli', 'English'],
  },
  {
    id: 'doc-16',
    name: 'Dr. Vandana Bisen',
    specialization: 'General Physician',
    specializationHi: 'जनरल फिजिशियन (सामान्य रोग विशेषज्ञ)',
    clinicId: 'clinic-15',
    consultationFee: 300,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    slots: [
      { time: '10:00 AM', period: 'Morning' },
      { time: '11:30 AM', period: 'Morning' },
      { time: '05:30 PM', period: 'Evening' },
      { time: '06:30 PM', period: 'Evening' },
    ],
    experienceYears: 11,
    languages: ['Hindi', 'English'],
  },
];

class DataStore {
  private useMongo = false;
  private state: DatabaseState = {
    users: [],
    clinics: [],
    doctors: [],
    appointments: [],
    adminSetupClaimed: false,
  };
  private bookingLock = false;

  async init() {
    const mongoUri = process.env.MONGODB_URI;
    if (mongoUri && mongoUri.startsWith('mongodb')) {
      try {
        await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 2000 });
        this.useMongo = true;
        console.log('Connected to MongoDB database');
        await this.seedMongoIfNeeded();
        return;
      } catch {
        console.log('Local MongoDB not reachable; using persistent JSON storage engine with atomic slot locking.');
        this.useMongo = false;
      }
    }

    this.loadFromFile();
  }

  private loadFromFile() {
    const dir = path.dirname(DB_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (fs.existsSync(DB_FILE_PATH)) {
      try {
        const raw = fs.readFileSync(DB_FILE_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as DatabaseState;
        if (parsed.clinics && parsed.clinics.length > 0) {
          this.state = parsed;
          // Auto-merge any newly added Madhya Pradesh seed clinics and doctors
          let updated = false;
          for (const seedClinic of INITIAL_CLINICS) {
            if (!this.state.clinics.some((c) => c.id === seedClinic.id)) {
              this.state.clinics.push(seedClinic);
              updated = true;
            }
          }
          for (const seedDoc of INITIAL_DOCTORS) {
            if (!this.state.doctors.some((d) => d.id === seedDoc.id)) {
              this.state.doctors.push(seedDoc);
              updated = true;
            }
          }
          // Ensure all pre-existing doctors have an approvalStatus
          for (const doc of this.state.doctors) {
            if (!doc.approvalStatus) {
              doc.approvalStatus = 'APPROVED';
              updated = true;
            }
          }
          // Ensure demo doctor login accounts exist
          if (!this.state.users.some((u) => u.role === 'doctor')) {
            const docPassHash = bcrypt.hashSync('doctor123', 10);
            this.state.users.push(
              {
                id: 'user-doc-1',
                name: 'Dr. Rajeshwar Sharma',
                phone: '9826055555',
                passwordHash: docPassHash,
                preferredLanguage: 'hi-IN',
                role: 'doctor',
                doctorId: 'doc-1',
                approvalStatus: 'APPROVED',
                createdAt: new Date().toISOString(),
              },
              {
                id: 'user-doc-8',
                name: 'Dr. Alok Dubey',
                phone: '9826077777',
                passwordHash: docPassHash,
                preferredLanguage: 'hi-IN',
                role: 'doctor',
                doctorId: 'doc-8',
                approvalStatus: 'APPROVED',
                createdAt: new Date().toISOString(),
              }
            );
            updated = true;
          }
          // Ensure demo admin account exists so 1-click Admin Console login works out-of-the-box
          if (!this.state.users.some((u) => u.role === 'admin')) {
            const adminPassHash = bcrypt.hashSync('admin123', 10);
            this.state.users.push({
              id: 'user-admin-demo',
              name: 'Awaaz Clinic Administrator',
              phone: '9999900000',
              passwordHash: adminPassHash,
              preferredLanguage: 'en-IN',
              role: 'admin',
              approvalStatus: 'APPROVED',
              createdAt: new Date().toISOString(),
            });
            this.state.adminSetupClaimed = true;
            updated = true;
          }
          if (updated) {
            this.saveToFile();
          }
          return;
        }
      } catch {
        // Re-seed if corrupted
      }
    }

    const demoPatientHash = bcrypt.hashSync('patient123', 10);
    const demoDoctorHash = bcrypt.hashSync('doctor123', 10);
    const demoAdminHash = bcrypt.hashSync('admin123', 10);
    const tomorrow = getTomorrowDateStr();

    this.state = {
      users: [
        {
          id: 'user-admin-demo',
          name: 'Awaaz Clinic Administrator',
          phone: '9999900000',
          passwordHash: demoAdminHash,
          preferredLanguage: 'en-IN',
          role: 'admin',
          approvalStatus: 'APPROVED',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'user-patient-1',
          name: 'Rameshchandra Verma',
          phone: '9826012345',
          passwordHash: demoPatientHash,
          preferredLanguage: 'hi-IN',
          role: 'patient',
          approvalStatus: 'APPROVED',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'user-doc-1',
          name: 'Dr. Rajeshwar Sharma',
          phone: '9826055555',
          passwordHash: demoDoctorHash,
          preferredLanguage: 'hi-IN',
          role: 'doctor',
          doctorId: 'doc-1',
          approvalStatus: 'APPROVED',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'user-doc-8',
          name: 'Dr. Alok Dubey',
          phone: '9826077777',
          passwordHash: demoDoctorHash,
          preferredLanguage: 'hi-IN',
          role: 'doctor',
          doctorId: 'doc-8',
          approvalStatus: 'APPROVED',
          createdAt: new Date().toISOString(),
        },
      ],
      clinics: INITIAL_CLINICS,
      doctors: INITIAL_DOCTORS.map((d) => ({ ...d, approvalStatus: 'APPROVED' as const })),
      appointments: [
        {
          id: 'appt-demo-1',
          bookingId: 'AWZ-2026-841',
          userId: 'user-patient-1',
          patientName: 'Rameshchandra Verma',
          patientPhone: '9826012345',
          clinicId: 'clinic-1',
          clinicName: 'Arogya Jan Seva Clinic (DEMO)',
          clinicLocality: 'Vijay Nagar',
          clinicCity: 'Indore',
          doctorId: 'doc-1',
          doctorName: 'Dr. Rajeshwar Sharma',
          specialization: 'General Physician',
          consultationFee: 300,
          appointmentDate: tomorrow,
          appointmentTime: '10:00 AM',
          status: 'CONFIRMED',
          bookedVia: 'VOICE',
          languageUsed: 'hi-IN',
          isDemo: true,
          createdAt: new Date().toISOString(),
        },
      ],
      adminSetupClaimed: true,
    };
    this.saveToFile();
  }

  private saveToFile() {
    if (this.useMongo) return;
    try {
      const dir = path.dirname(DB_FILE_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to persist DB state:', err);
    }
  }

  private async seedMongoIfNeeded() {
    const count = await ClinicModel.countDocuments();
    if (count === 0) {
      for (const c of INITIAL_CLINICS) {
        await ClinicModel.create(c);
      }
      for (const d of INITIAL_DOCTORS) {
        await DoctorModel.create({ ...d, approvalStatus: 'APPROVED' });
      }
    }
  }

  // Admin Bootstrap & Auth methods
  isAdminBootstrapped(): boolean {
    if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
      return true;
    }
    const hasAdmin = this.state.users.some((u) => u.role === 'admin');
    return hasAdmin || this.state.adminSetupClaimed;
  }

  async claimAdminAccount(name: string, phone: string, passwordPlain: string): Promise<IUser> {
    const hash = await bcrypt.hash(passwordPlain, 10);
    const existingIdx = this.state.users.findIndex((u) => u.phone === phone);
    let adminUser: IUser;
    if (existingIdx >= 0) {
      this.state.users[existingIdx].role = 'admin';
      this.state.users[existingIdx].passwordHash = hash;
      this.state.users[existingIdx].name = name;
      this.state.users[existingIdx].approvalStatus = 'APPROVED';
      adminUser = this.state.users[existingIdx];
    } else {
      adminUser = {
        id: `user-admin-${Date.now()}`,
        name,
        phone,
        passwordHash: hash,
        preferredLanguage: 'en-IN',
        role: 'admin',
        approvalStatus: 'APPROVED',
        createdAt: new Date().toISOString(),
      };
      this.state.users.push(adminUser);
    }
    this.state.adminSetupClaimed = true;
    this.saveToFile();
    return adminUser;
  }

  async findUserByPhone(phone: string): Promise<IUser | undefined> {
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    return this.state.users.find((u) => u.phone.replace(/\D/g, '').slice(-10) === cleanPhone);
  }

  async findUserById(id: string): Promise<IUser | undefined> {
    return this.state.users.find((u) => u.id === id);
  }

  async createUser(data: Omit<IUser, 'id' | 'createdAt'>): Promise<IUser> {
    const user: IUser = {
      ...data,
      approvalStatus: data.approvalStatus || 'APPROVED',
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.state.users.push(user);
    this.saveToFile();
    return user;
  }

  // Clinics & Doctors (Only APPROVED doctors are shown to patients in public discovery)
  async getClinics(filters?: { city?: string; locality?: string; specialization?: string; search?: string }) {
    let clinics = [...this.state.clinics];
    const approvedDoctors = this.state.doctors.filter(
      (d) => !d.approvalStatus || d.approvalStatus === 'APPROVED'
    );

    if (filters?.city) {
      const c = filters.city.toLowerCase();
      clinics = clinics.filter((cl) => cl.city.toLowerCase().includes(c));
    }
    if (filters?.locality) {
      const loc = filters.locality.toLowerCase();
      clinics = clinics.filter(
        (cl) =>
          cl.locality.toLowerCase().includes(loc) ||
          cl.address.toLowerCase().includes(loc) ||
          cl.city.toLowerCase().includes(loc)
      );
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      clinics = clinics.filter((cl) => {
        const clinicDocs = approvedDoctors.filter((d) => d.clinicId === cl.id);
        const docMatch = clinicDocs.some(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            d.specialization.toLowerCase().includes(q) ||
            d.specializationHi.includes(q)
        );
        return (
          cl.name.toLowerCase().includes(q) ||
          cl.locality.toLowerCase().includes(q) ||
          cl.city.toLowerCase().includes(q) ||
          docMatch
        );
      });
    }

    if (filters?.specialization && filters.specialization !== 'ALL') {
      const spec = filters.specialization.toLowerCase();
      clinics = clinics.filter((cl) => {
        const clinicDocs = approvedDoctors.filter((d) => d.clinicId === cl.id);
        return clinicDocs.some((d) => d.specialization.toLowerCase().includes(spec));
      });
    }

    return clinics.map((cl) => ({
      ...cl,
      doctors: approvedDoctors.filter((d) => d.clinicId === cl.id),
    }));
  }

  async getClinicById(id: string) {
    const clinic = this.state.clinics.find((c) => c.id === id);
    if (!clinic) return null;
    const doctors = this.state.doctors.filter(
      (d) => d.clinicId === clinic.id && (!d.approvalStatus || d.approvalStatus === 'APPROVED')
    );
    return { ...clinic, doctors };
  }

  async addClinic(data: Omit<IClinic, 'id'>): Promise<IClinic> {
    const clinic: IClinic = {
      ...data,
      id: `clinic-${Date.now()}`,
      isDemo: true,
    };
    this.state.clinics.push(clinic);
    this.saveToFile();
    return clinic;
  }

  async updateClinic(id: string, data: Partial<IClinic>): Promise<IClinic | null> {
    const idx = this.state.clinics.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    this.state.clinics[idx] = { ...this.state.clinics[idx], ...data, id };
    this.saveToFile();
    return this.state.clinics[idx];
  }

  async deleteClinic(id: string): Promise<boolean> {
    const prevLen = this.state.clinics.length;
    this.state.clinics = this.state.clinics.filter((c) => c.id !== id);
    this.state.doctors = this.state.doctors.filter((d) => d.clinicId !== id);
    this.saveToFile();
    return this.state.clinics.length < prevLen;
  }

  // Doctors & Slots
  async getDoctors(filters?: {
    clinicId?: string;
    specialization?: string;
    location?: string;
    includePending?: boolean;
  }) {
    let docs = [...this.state.doctors];
    if (!filters?.includePending) {
      docs = docs.filter((d) => !d.approvalStatus || d.approvalStatus === 'APPROVED');
    }
    if (filters?.clinicId) {
      docs = docs.filter((d) => d.clinicId === filters.clinicId);
    }
    if (filters?.specialization && filters.specialization !== 'ALL') {
      const s = filters.specialization.toLowerCase();
      docs = docs.filter((d) => d.specialization.toLowerCase().includes(s));
    }
    if (filters?.location) {
      const loc = filters.location.toLowerCase();
      docs = docs.filter((d) => {
        const cl = this.state.clinics.find((c) => c.id === d.clinicId);
        if (!cl) return false;
        return (
          cl.locality.toLowerCase().includes(loc) ||
          cl.city.toLowerCase().includes(loc) ||
          cl.address.toLowerCase().includes(loc)
        );
      });
    }

    return docs.map((d) => {
      const clinic = this.state.clinics.find((c) => c.id === d.clinicId);
      const docUser = this.state.users.find((u) => u.doctorId === d.id);
      return {
        ...d,
        phone: d.phone || docUser?.phone || '',
        approvalStatus: d.approvalStatus || docUser?.approvalStatus || 'APPROVED',
        clinicName: clinic?.name || 'Demo Clinic',
        clinicLocality: clinic?.locality || '',
        clinicCity: clinic?.city || '',
        clinicAddress: clinic?.address || '',
      };
    });
  }

  async getDoctorById(id: string) {
    const doc = this.state.doctors.find((d) => d.id === id);
    if (!doc) return null;
    const clinic = this.state.clinics.find((c) => c.id === doc.clinicId);
    const docUser = this.state.users.find((u) => u.doctorId === doc.id);
    return {
      ...doc,
      phone: doc.phone || docUser?.phone || '',
      approvalStatus: doc.approvalStatus || docUser?.approvalStatus || 'APPROVED',
      clinicName: clinic?.name || 'Demo Clinic',
      clinicLocality: clinic?.locality || '',
      clinicCity: clinic?.city || '',
      clinicAddress: clinic?.address || '',
    };
  }

  async addDoctor(data: Omit<IDoctor, 'id'>): Promise<IDoctor> {
    const doc: IDoctor = {
      ...data,
      approvalStatus: data.approvalStatus || 'APPROVED',
      createdAt: new Date().toISOString(),
      id: `doc-${Date.now()}`,
    };
    this.state.doctors.push(doc);
    this.saveToFile();
    return doc;
  }

  async updateDoctorApprovalStatus(
    doctorId: string,
    approvalStatus: 'APPROVED' | 'REJECTED' | 'PENDING'
  ) {
    const docIdx = this.state.doctors.findIndex((d) => d.id === doctorId);
    if (docIdx === -1) return null;
    this.state.doctors[docIdx].approvalStatus = approvalStatus;

    // Also update linked user record
    for (const u of this.state.users) {
      if (u.doctorId === doctorId) {
        u.approvalStatus = approvalStatus;
      }
    }
    this.saveToFile();
    return this.getDoctorById(doctorId);
  }

  async updateDoctorSlots(doctorId: string, slots: IDoctor['slots']): Promise<IDoctor | null> {
    const idx = this.state.doctors.findIndex((d) => d.id === doctorId);
    if (idx === -1) return null;
    this.state.doctors[idx].slots = slots;
    this.saveToFile();
    return this.state.doctors[idx];
  }

  async updateDoctorProfile(
    doctorId: string,
    updates: { consultationFee?: number; availableDays?: string[]; experienceYears?: number }
  ): Promise<IDoctor | null> {
    const idx = this.state.doctors.findIndex((d) => d.id === doctorId);
    if (idx === -1) return null;
    if (typeof updates.consultationFee === 'number' && updates.consultationFee > 0) {
      this.state.doctors[idx].consultationFee = updates.consultationFee;
    }
    if (Array.isArray(updates.availableDays) && updates.availableDays.length > 0) {
      this.state.doctors[idx].availableDays = updates.availableDays;
    }
    if (typeof updates.experienceYears === 'number' && updates.experienceYears >= 0) {
      this.state.doctors[idx].experienceYears = updates.experienceYears;
    }
    this.saveToFile();
    return this.state.doctors[idx];
  }

  async getAvailableSlots(doctorId: string, date: string) {
    const doc = this.state.doctors.find((d) => d.id === doctorId);
    if (!doc) return [];

    const bookedTimes = new Set(
      this.state.appointments
        .filter(
          (a) =>
            a.doctorId === doctorId &&
            a.appointmentDate === date &&
            a.status === 'CONFIRMED'
        )
        .map((a) => a.appointmentTime.toLowerCase())
    );

    return doc.slots.map((slot) => ({
      ...slot,
      isAvailable: !bookedTimes.has(slot.time.toLowerCase()),
    }));
  }

  // Atomic Slot Reservation & Booking
  async createAppointmentAtomically(params: {
    userId?: string;
    patientName: string;
    patientPhone: string;
    clinicId: string;
    doctorId: string;
    appointmentDate: string;
    appointmentTime: string;
    bookedVia: 'VOICE' | 'WEB';
    languageUsed: string;
  }): Promise<{ success: boolean; appointment?: IAppointment; error?: string }> {
    while (this.bookingLock) {
      await new Promise((r) => setTimeout(r, 25));
    }
    this.bookingLock = true;

    try {
      const clinic = this.state.clinics.find((c) => c.id === params.clinicId);
      const doctor = this.state.doctors.find((d) => d.id === params.doctorId);

      if (!clinic || !doctor) {
        return { success: false, error: 'Selected clinic or doctor does not exist.' };
      }

      if (doctor.clinicId !== clinic.id) {
        return { success: false, error: 'Selected doctor does not practice at this clinic.' };
      }

      const validSlot = doctor.slots.find(
        (s) => s.time.toLowerCase() === params.appointmentTime.trim().toLowerCase()
      );
      if (!validSlot) {
        return {
          success: false,
          error: `Slot ${params.appointmentTime} is not part of ${doctor.name}'s schedule.`,
        };
      }

      const alreadyBooked = this.state.appointments.find(
        (a) =>
          a.doctorId === doctor.id &&
          a.appointmentDate === params.appointmentDate &&
          a.appointmentTime.toLowerCase() === validSlot.time.toLowerCase() &&
          a.status === 'CONFIRMED'
      );

      if (alreadyBooked) {
        return {
          success: false,
          error: `Slot ${validSlot.time} on ${params.appointmentDate} with ${doctor.name} is already booked. Please choose another slot.`,
        };
      }

      const randomDigits = Math.floor(100 + Math.random() * 900);
      const bookingId = `AWZ-2026-${randomDigits}`;

      const appointment: IAppointment = {
        id: `appt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        bookingId,
        userId: params.userId,
        patientName: params.patientName.trim(),
        patientPhone: params.patientPhone.trim(),
        clinicId: clinic.id,
        clinicName: clinic.name,
        clinicLocality: clinic.locality,
        clinicCity: clinic.city,
        doctorId: doctor.id,
        doctorName: doctor.name,
        specialization: doctor.specialization,
        consultationFee: doctor.consultationFee,
        appointmentDate: params.appointmentDate,
        appointmentTime: validSlot.time,
        status: 'CONFIRMED',
        bookedVia: params.bookedVia,
        languageUsed: params.languageUsed,
        isDemo: true,
        createdAt: new Date().toISOString(),
      };

      this.state.appointments.unshift(appointment);
      this.saveToFile();

      return { success: true, appointment };
    } finally {
      this.bookingLock = false;
    }
  }

  async getAppointments(filters?: { userId?: string; patientPhone?: string; doctorId?: string }) {
    let list = [...this.state.appointments];
    if (filters?.doctorId) {
      list = list.filter((a) => a.doctorId === filters.doctorId);
    }
    if (filters?.userId || filters?.patientPhone) {
      const cleanPhone = filters.patientPhone?.replace(/\D/g, '').slice(-10);
      list = list.filter((a) => {
        if (filters.userId && a.userId === filters.userId) return true;
        if (cleanPhone && a.patientPhone.replace(/\D/g, '').slice(-10) === cleanPhone) return true;
        return false;
      });
    }
    return list;
  }

  async getAppointmentById(idOrBookingId: string): Promise<IAppointment | null> {
    return (
      this.state.appointments.find(
        (a) => a.id === idOrBookingId || a.bookingId.toLowerCase() === idOrBookingId.toLowerCase()
      ) || null
    );
  }

  async updateAppointmentStatus(
    idOrBookingId: string,
    status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED'
  ): Promise<IAppointment | null> {
    const idx = this.state.appointments.findIndex(
      (a) => a.id === idOrBookingId || a.bookingId.toLowerCase() === idOrBookingId.toLowerCase()
    );
    if (idx === -1) return null;
    this.state.appointments[idx].status = status;
    this.saveToFile();
    return this.state.appointments[idx];
  }
}

export const db = new DataStore();
