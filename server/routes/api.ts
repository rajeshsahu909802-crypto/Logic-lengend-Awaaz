import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { db, getTomorrowDateStr } from '../config/database.ts';
import {
  AuthenticatedRequest,
  signToken,
  requireAuth,
  optionalAuth,
  requireAdmin,
  requireDoctor,
} from '../middleware/auth.ts';
import { processConversationTurn } from '../services/aiConversationService.ts';

export const apiRouter = Router();

// Helper to sanitize strings and prevent NoSQL operator objects
function cleanString(val: unknown, maxLen = 200): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

// ============================================================================
// 1. AUTHENTICATION & FIRST-RUN ADMIN BOOTSTRAP ROUTES
// ============================================================================

apiRouter.get('/auth/bootstrap-status', (_req: Request, res: Response) => {
  res.json({
    adminBootstrapped: db.isAdminBootstrapped(),
    hasEnvPasscode: Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0),
  });
});

apiRouter.post('/auth/bootstrap-admin', async (req: Request, res: Response) => {
  try {
    const name = cleanString(req.body?.name, 80) || 'Awaaz Clinic Administrator';
    const phone = cleanString(req.body?.phone, 15).replace(/\D/g, '').slice(-10);
    const password = cleanString(req.body?.password, 100);

    if (!phone || phone.length !== 10) {
      res.status(400).json({ error: 'Please provide a valid 10-digit administrator phone number.' });
      return;
    }
    if (!password || password.length < 6) {
      res.status(400).json({ error: 'Admin password must be at least 6 characters long.' });
      return;
    }

    const adminUser = await db.claimAdminAccount(name, phone, password);
    const token = signToken({
      userId: adminUser.id,
      name: adminUser.name,
      phone: adminUser.phone,
      role: 'admin',
      preferredLanguage: adminUser.preferredLanguage,
    });

    res.status(201).json({
      token,
      user: {
        id: adminUser.id,
        name: adminUser.name,
        phone: adminUser.phone,
        role: adminUser.role,
        preferredLanguage: adminUser.preferredLanguage,
      },
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to claim admin account.' });
  }
});

apiRouter.post('/auth/register', async (req: Request, res: Response) => {
  try {
    const name = cleanString(req.body?.name, 80);
    const phone = cleanString(req.body?.phone, 15).replace(/\D/g, '').slice(-10);
    const password = cleanString(req.body?.password, 100);
    const preferredLanguage = req.body?.preferredLanguage === 'en-IN' ? 'en-IN' : 'hi-IN';

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!phone || phone.length !== 10) {
      res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
      return;
    }
    if (!password || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const existing = await db.findUserByPhone(phone);
    if (existing) {
      res.status(409).json({ error: 'An account with this mobile number already exists. Please sign in.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await db.createUser({
      name,
      phone,
      passwordHash,
      preferredLanguage,
      role: 'patient',
    });

    const token = signToken({
      userId: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role,
      preferredLanguage: user.preferredLanguage,
    });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        preferredLanguage: user.preferredLanguage,
      },
    });
  } catch {
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

apiRouter.post('/auth/login', async (req: Request, res: Response) => {
  try {
    const phone = cleanString(req.body?.phone, 15).replace(/\D/g, '').slice(-10);
    const password = cleanString(req.body?.password, 100);

    if (!phone || !password) {
      res.status(400).json({ error: 'Please provide both mobile number and password.' });
      return;
    }

    const envAdminPasscode = process.env.ADMIN_PASSCODE;
    if (envAdminPasscode && envAdminPasscode.trim().length > 0 && password === envAdminPasscode.trim()) {
      const token = signToken({
        userId: 'admin-env',
        name: 'Awaaz System Admin',
        phone,
        role: 'admin',
        preferredLanguage: 'en-IN',
      });
      res.json({
        token,
        user: {
          id: 'admin-env',
          name: 'Awaaz System Admin',
          phone,
          role: 'admin',
          preferredLanguage: 'en-IN',
        },
      });
      return;
    }

    const user = await db.findUserByPhone(phone);
    if (!user) {
      res.status(401).json({ error: 'Invalid mobile number or password.' });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid mobile number or password.' });
      return;
    }

    if (user.role === 'doctor') {
      const linkedDoc = user.doctorId ? await db.getDoctorById(user.doctorId) : null;
      const status = linkedDoc?.approvalStatus || user.approvalStatus || 'APPROVED';
      if (status === 'PENDING') {
        res.status(403).json({
          error:
            'Your doctor account is currently PENDING Admin Approval. Please wait for the administrator to approve your registration in the Admin Console before signing in.',
          approvalStatus: 'PENDING',
        });
        return;
      }
      if (status === 'REJECTED') {
        res.status(403).json({
          error:
            'Your doctor registration was declined by the clinic administrator. Please contact the clinic admin.',
          approvalStatus: 'REJECTED',
        });
        return;
      }
    }

    const token = signToken({
      userId: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role,
      doctorId: user.doctorId,
      preferredLanguage: user.preferredLanguage,
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        doctorId: user.doctorId,
        approvalStatus: user.approvalStatus || 'APPROVED',
        preferredLanguage: user.preferredLanguage,
      },
    });
  } catch {
    res.status(500).json({ error: 'Sign in failed. Please try again.' });
  }
});

// ============================================================================
// 2. CLINICS & DOCTORS DISCOVERY ROUTES
// ============================================================================

apiRouter.get('/clinics', async (req: Request, res: Response) => {
  try {
    const city = cleanString(req.query.city, 60);
    const locality = cleanString(req.query.locality, 60);
    const specialization = cleanString(req.query.specialization, 60);
    const search = cleanString(req.query.search, 100);

    const clinics = await db.getClinics({
      city: city || undefined,
      locality: locality || undefined,
      specialization: specialization || undefined,
      search: search || undefined,
    });

    res.json({ clinics, isDemoMode: true });
  } catch {
    res.status(500).json({ error: 'Failed to load clinics.' });
  }
});

apiRouter.get('/clinics/:id', async (req: Request, res: Response) => {
  try {
    const id = cleanString(req.params.id, 60);
    const clinic = await db.getClinicById(id);
    if (!clinic) {
      res.status(404).json({ error: 'Clinic not found.' });
      return;
    }
    res.json({ clinic });
  } catch {
    res.status(500).json({ error: 'Failed to load clinic details.' });
  }
});

apiRouter.get('/doctors', async (req: Request, res: Response) => {
  try {
    const clinicId = cleanString(req.query.clinicId, 60);
    const specialization = cleanString(req.query.specialization, 60);
    const location = cleanString(req.query.location, 60);

    const doctors = await db.getDoctors({
      clinicId: clinicId || undefined,
      specialization: specialization || undefined,
      location: location || undefined,
    });
    res.json({ doctors });
  } catch {
    res.status(500).json({ error: 'Failed to load doctors.' });
  }
});

apiRouter.get('/doctors/:id/slots', async (req: Request, res: Response) => {
  try {
    const doctorId = cleanString(req.params.id, 60);
    const date = cleanString(req.query.date, 20) || getTomorrowDateStr();
    const slots = await db.getAvailableSlots(doctorId, date);
    res.json({ doctorId, date, slots });
  } catch {
    res.status(500).json({ error: 'Failed to load doctor slots.' });
  }
});

// ============================================================================
// 3. APPOINTMENTS & ATOMIC BOOKING ROUTES
// ============================================================================

apiRouter.post('/appointments', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const clinicId = cleanString(req.body?.clinicId, 60);
    const doctorId = cleanString(req.body?.doctorId, 60);
    const appointmentDate = cleanString(req.body?.appointmentDate, 20) || getTomorrowDateStr();
    const appointmentTime = cleanString(req.body?.appointmentTime, 20);
    const patientName = cleanString(req.body?.patientName, 80) || req.user?.name || '';
    const patientPhone = cleanString(req.body?.patientPhone, 15).replace(/\D/g, '').slice(-10) || req.user?.phone || '';
    const bookedVia = req.body?.bookedVia === 'WEB' ? 'WEB' : 'VOICE';
    const languageUsed = cleanString(req.body?.languageUsed, 15) || 'hi-IN';

    if (!clinicId || !doctorId || !appointmentTime) {
      res.status(400).json({ error: 'Clinic, doctor, and appointment time slot are required.' });
      return;
    }
    if (!patientName || patientName.length < 2) {
      res.status(400).json({ error: 'Patient full name is required to confirm the booking.' });
      return;
    }
    if (!patientPhone || patientPhone.length !== 10) {
      res.status(400).json({ error: 'A valid 10-digit patient contact number is required.' });
      return;
    }

    const result = await db.createAppointmentAtomically({
      userId: req.user?.userId,
      patientName,
      patientPhone,
      clinicId,
      doctorId,
      appointmentDate,
      appointmentTime,
      bookedVia,
      languageUsed,
    });

    if (!result.success || !result.appointment) {
      res.status(409).json({ error: result.error || 'Could not reserve slot.' });
      return;
    }

    res.status(201).json({
      message: 'Appointment slot reserved and confirmed in database.',
      appointment: result.appointment,
    });
  } catch {
    res.status(500).json({ error: 'Failed to book appointment.' });
  }
});

apiRouter.get('/appointments/my', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const queryPhone = cleanString(req.query.phone, 15).replace(/\D/g, '').slice(-10);
    const userId = req.user?.userId;
    const phone = queryPhone || req.user?.phone;

    const appointments = await db.getAppointments(
      userId || phone ? { userId, patientPhone: phone } : undefined
    );
    res.json({ appointments });
  } catch {
    res.status(500).json({ error: 'Failed to fetch appointments.' });
  }
});

apiRouter.get('/appointments/:id', async (req: Request, res: Response) => {
  try {
    const id = cleanString(req.params.id, 60);
    const appointment = await db.getAppointmentById(id);
    if (!appointment) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }
    res.json({ appointment });
  } catch {
    res.status(500).json({ error: 'Failed to fetch appointment details.' });
  }
});

apiRouter.patch('/appointments/:id/cancel', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = cleanString(req.params.id, 60);
    const existing = await db.getAppointmentById(id);
    if (!existing) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }

    const updated = await db.updateAppointmentStatus(id, 'CANCELLED');
    res.json({
      message: 'Appointment cancelled and slot released.',
      appointment: updated,
    });
  } catch {
    res.status(500).json({ error: 'Failed to cancel appointment.' });
  }
});

// ============================================================================
// 4. AI & VOICE INTENT CONVERSATION ROUTES
// ============================================================================

async function handleVoiceConversation(req: Request, res: Response) {
  try {
    const message = cleanString(req.body?.message, 500);
    const language = req.body?.language === 'en-IN' ? 'en-IN' : 'hi-IN';
    const context = typeof req.body?.context === 'object' && req.body?.context !== null ? req.body.context : {};
    const history = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!message) {
      res.status(400).json({ error: 'Voice transcript or message cannot be empty.' });
      return;
    }

    const aiResponse = await processConversationTurn({
      message,
      language,
      context,
      history,
    });

    res.json(aiResponse);
  } catch (err) {
    console.error('Error in voice conversation handler:', err);
    res.status(500).json({ error: 'Failed to process conversation turn.' });
  }
}

apiRouter.post('/ai/conversation', handleVoiceConversation);
apiRouter.post('/voice/intent', handleVoiceConversation);

// ============================================================================
// 5. ADMIN DASHBOARD ROUTES (ROLE-BASED ACCESS CONTROL)
// ============================================================================

apiRouter.get('/admin/dashboard', requireAuth, requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const clinics = await db.getClinics();
    const doctors = await db.getDoctors({ includePending: true });
    const appointments = await db.getAppointments();

    const confirmedCount = appointments.filter((a) => a.status === 'CONFIRMED').length;
    const cancelledCount = appointments.filter((a) => a.status === 'CANCELLED').length;
    const voiceBookingsCount = appointments.filter((a) => a.bookedVia === 'VOICE').length;
    const pendingDoctorsCount = doctors.filter((d) => d.approvalStatus === 'PENDING').length;

    res.json({
      stats: {
        totalClinics: clinics.length,
        totalDoctors: doctors.filter((d) => d.approvalStatus === 'APPROVED').length,
        pendingDoctorsCount,
        totalAppointments: appointments.length,
        confirmedCount,
        cancelledCount,
        voiceBookingsCount,
      },
      clinics,
      doctors,
      appointments,
    });
  } catch {
    res.status(500).json({ error: 'Failed to load admin dashboard metrics.' });
  }
});

apiRouter.patch(
  '/admin/doctors/:id/approval',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const doctorId = cleanString(req.params.id, 60);
      const approvalStatus = req.body?.approvalStatus;
      if (!['APPROVED', 'REJECTED', 'PENDING'].includes(approvalStatus)) {
        res.status(400).json({ error: 'Invalid approvalStatus. Use APPROVED or REJECTED.' });
        return;
      }

      const updated = await db.updateDoctorApprovalStatus(doctorId, approvalStatus);
      if (!updated) {
        res.status(404).json({ error: 'Doctor not found.' });
        return;
      }

      res.json({
        doctor: updated,
        message: `Doctor ${updated.name} has been ${approvalStatus.toLowerCase()}.`,
      });
    } catch {
      res.status(500).json({ error: 'Failed to update doctor approval status.' });
    }
  }
);

apiRouter.post('/admin/clinics', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const name = cleanString(req.body?.name, 100);
    const address = cleanString(req.body?.address, 200);
    const city = cleanString(req.body?.city, 60);
    const locality = cleanString(req.body?.locality, 60);
    const contactNumber = cleanString(req.body?.contactNumber, 25);

    if (!name || !address || !city || !locality || !contactNumber) {
      res.status(400).json({ error: 'All clinic fields (name, address, city, locality, contactNumber) are required.' });
      return;
    }

    const formattedName = name.includes('(DEMO)') ? name : `${name} (DEMO)`;
    const clinic = await db.addClinic({
      name: formattedName,
      address,
      city,
      locality,
      contactNumber,
      isDemo: true,
    });

    res.status(201).json({ clinic });
  } catch {
    res.status(500).json({ error: 'Failed to create clinic.' });
  }
});

apiRouter.put('/admin/clinics/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = cleanString(req.params.id, 60);
    const updated = await db.updateClinic(id, {
      name: cleanString(req.body?.name, 100) || undefined,
      address: cleanString(req.body?.address, 200) || undefined,
      city: cleanString(req.body?.city, 60) || undefined,
      locality: cleanString(req.body?.locality, 60) || undefined,
      contactNumber: cleanString(req.body?.contactNumber, 25) || undefined,
    });
    if (!updated) {
      res.status(404).json({ error: 'Clinic not found.' });
      return;
    }
    res.json({ clinic: updated });
  } catch {
    res.status(500).json({ error: 'Failed to update clinic.' });
  }
});

apiRouter.delete('/admin/clinics/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = cleanString(req.params.id, 60);
    const ok = await db.deleteClinic(id);
    if (!ok) {
      res.status(404).json({ error: 'Clinic not found.' });
      return;
    }
    res.json({ message: 'Clinic deleted.' });
  } catch {
    res.status(500).json({ error: 'Failed to delete clinic.' });
  }
});

apiRouter.post('/admin/doctors', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const name = cleanString(req.body?.name, 80);
    const specialization = cleanString(req.body?.specialization, 60);
    const specializationHi = cleanString(req.body?.specializationHi, 80) || specialization;
    const clinicId = cleanString(req.body?.clinicId, 60);
    const consultationFee = Number(req.body?.consultationFee) || 300;
    const experienceYears = Number(req.body?.experienceYears) || 10;

    if (!name || !specialization || !clinicId) {
      res.status(400).json({ error: 'Doctor name, specialization, and clinic are required.' });
      return;
    }

    const doctor = await db.addDoctor({
      name,
      specialization,
      specializationHi,
      clinicId,
      consultationFee,
      availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      slots: [
        { time: '10:00 AM', period: 'Morning' },
        { time: '11:30 AM', period: 'Morning' },
        { time: '05:00 PM', period: 'Evening' },
        { time: '06:30 PM', period: 'Evening' },
      ],
      experienceYears,
      languages: ['Hindi', 'English'],
      approvalStatus: 'APPROVED',
    });

    res.status(201).json({ doctor });
  } catch {
    res.status(500).json({ error: 'Failed to add doctor.' });
  }
});

apiRouter.put('/admin/doctors/:id/slots', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const doctorId = cleanString(req.params.id, 60);
    const rawSlots = Array.isArray(req.body?.slots) ? req.body.slots : [];
    const validSlots = rawSlots
      .filter((s: { time?: unknown }) => typeof s?.time === 'string' && s.time.trim().length > 0)
      .map((s: { time: string; period?: string }) => ({
        time: cleanString(s.time, 20),
        period: (['Morning', 'Afternoon', 'Evening'].includes(s.period || '') ? s.period : 'Evening') as
          | 'Morning'
          | 'Afternoon'
          | 'Evening',
      }));

    const updated = await db.updateDoctorSlots(doctorId, validSlots);
    if (!updated) {
      res.status(404).json({ error: 'Doctor not found.' });
      return;
    }
    res.json({ doctor: updated });
  } catch {
    res.status(500).json({ error: 'Failed to update doctor slots.' });
  }
});

apiRouter.get('/admin/appointments', requireAuth, requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const appointments = await db.getAppointments();
    res.json({ appointments });
  } catch {
    res.status(500).json({ error: 'Failed to load appointments.' });
  }
});

apiRouter.patch('/admin/appointments/:id/status', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = cleanString(req.params.id, 60);
    const status = req.body?.status;
    if (!['CONFIRMED', 'CANCELLED', 'COMPLETED'].includes(status)) {
      res.status(400).json({ error: 'Invalid appointment status.' });
      return;
    }
    const updated = await db.updateAppointmentStatus(id, status);
    if (!updated) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }
    res.json({ appointment: updated });
  } catch {
    res.status(500).json({ error: 'Failed to update appointment status.' });
  }
});

// ============================================================================
// 6. DOCTOR PORTAL ROUTES (DOCTOR REGISTRATION -> ADMIN APPROVAL -> LOGIN)
// ============================================================================

apiRouter.post('/auth/register-doctor', async (req: Request, res: Response) => {
  try {
    const name = cleanString(req.body?.name, 80);
    const phone = cleanString(req.body?.phone, 15).replace(/\D/g, '').slice(-10);
    const password = cleanString(req.body?.password, 100);
    const specialization = cleanString(req.body?.specialization, 60) || 'General Physician';
    const specializationHi = cleanString(req.body?.specializationHi, 80) || 'जनरल फिजिशियन';
    const clinicId = cleanString(req.body?.clinicId, 60) || 'clinic-1';
    const consultationFee = Number(req.body?.consultationFee) || 350;
    const experienceYears = Number(req.body?.experienceYears) || 10;

    if (!name || name.length < 3) {
      res.status(400).json({ error: 'Please enter your full doctor name (e.g., Dr. Sanjay Tiwari).' });
      return;
    }
    if (!phone || phone.length !== 10) {
      res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
      return;
    }
    if (!password || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const existing = await db.findUserByPhone(phone);
    if (existing) {
      res.status(409).json({ error: 'An account with this mobile number already exists. Please sign in.' });
      return;
    }

    const formattedDocName = name.toLowerCase().startsWith('dr.') ? name : `Dr. ${name}`;
    const newDoctor = await db.addDoctor({
      name: formattedDocName,
      phone,
      specialization,
      specializationHi,
      clinicId,
      consultationFee,
      availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      slots: [
        { time: '10:00 AM', period: 'Morning' },
        { time: '11:30 AM', period: 'Morning' },
        { time: '05:00 PM', period: 'Evening' },
        { time: '06:30 PM', period: 'Evening' },
      ],
      experienceYears,
      languages: ['Hindi', 'English'],
      approvalStatus: 'PENDING',
    });

    const passwordHash = await bcrypt.hash(password, 10);
    await db.createUser({
      name: formattedDocName,
      phone,
      passwordHash,
      preferredLanguage: 'hi-IN',
      role: 'doctor',
      doctorId: newDoctor.id,
      approvalStatus: 'PENDING',
    });

    const fullDoctor = await db.getDoctorById(newDoctor.id);

    res.status(201).json({
      pendingApproval: true,
      approvalStatus: 'PENDING',
      phone,
      doctor: fullDoctor || newDoctor,
      message:
        'Doctor registration submitted! Your account is currently PENDING Admin Approval. Once the administrator approves your registration in the Admin Console, you can sign in and manage your appointment slots.',
    });
  } catch {
    res.status(500).json({ error: 'Doctor registration failed. Please try again.' });
  }
});

apiRouter.get('/auth/doctor-status', async (req: Request, res: Response) => {
  try {
    const phone = cleanString(req.query.phone, 15).replace(/\D/g, '').slice(-10);
    if (!phone || phone.length !== 10) {
      res.status(400).json({ error: 'Please provide a valid 10-digit doctor mobile number.' });
      return;
    }
    const user = await db.findUserByPhone(phone);
    if (!user || user.role !== 'doctor') {
      res.status(404).json({ error: 'No doctor registration found for this mobile number.' });
      return;
    }
    const doctor = user.doctorId ? await db.getDoctorById(user.doctorId) : null;
    const approvalStatus = doctor?.approvalStatus || user.approvalStatus || 'PENDING';
    res.json({
      name: user.name,
      phone: user.phone,
      approvalStatus,
      doctor,
    });
  } catch {
    res.status(500).json({ error: 'Failed to check doctor approval status.' });
  }
});

apiRouter.get('/doctor/me', requireAuth, requireDoctor, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const doctorId = req.user?.doctorId || 'doc-1';
    const doctor = await db.getDoctorById(doctorId);
    if (!doctor) {
      res.status(404).json({ error: 'Doctor profile not found.' });
      return;
    }
    const appointments = await db.getAppointments({ doctorId: doctor.id });
    res.json({
      doctor,
      appointments,
    });
  } catch {
    res.status(500).json({ error: 'Failed to load doctor portal dashboard.' });
  }
});

apiRouter.put('/doctor/slots', requireAuth, requireDoctor, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const doctorId = req.user?.doctorId || cleanString(req.body?.doctorId, 60) || 'doc-1';
    const rawSlots = Array.isArray(req.body?.slots) ? req.body.slots : [];
    const validSlots = rawSlots
      .filter((s: { time?: unknown }) => typeof s?.time === 'string' && s.time.trim().length > 0)
      .map((s: { time: string; period?: string }) => ({
        time: cleanString(s.time, 20),
        period: (['Morning', 'Afternoon', 'Evening'].includes(s.period || '') ? s.period : 'Evening') as
          | 'Morning'
          | 'Afternoon'
          | 'Evening',
      }));

    const updated = await db.updateDoctorSlots(doctorId, validSlots);
    if (!updated) {
      res.status(404).json({ error: 'Doctor profile not found.' });
      return;
    }
    res.json({ doctor: updated, message: 'Appointment slots updated successfully.' });
  } catch {
    res.status(500).json({ error: 'Failed to update doctor slots.' });
  }
});

apiRouter.put('/doctor/profile', requireAuth, requireDoctor, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const doctorId = req.user?.doctorId || cleanString(req.body?.doctorId, 60) || 'doc-1';
    const consultationFee = Number(req.body?.consultationFee);
    const experienceYears = Number(req.body?.experienceYears);
    const availableDays = Array.isArray(req.body?.availableDays)
      ? req.body.availableDays.map((d: unknown) => cleanString(d, 10)).filter(Boolean)
      : undefined;

    const updated = await db.updateDoctorProfile(doctorId, {
      consultationFee: !isNaN(consultationFee) ? consultationFee : undefined,
      experienceYears: !isNaN(experienceYears) ? experienceYears : undefined,
      availableDays,
    });

    if (!updated) {
      res.status(404).json({ error: 'Doctor profile not found.' });
      return;
    }
    res.json({ doctor: updated });
  } catch {
    res.status(500).json({ error: 'Failed to update doctor profile.' });
  }
});

apiRouter.patch('/doctor/appointments/:id/status', requireAuth, requireDoctor, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = cleanString(req.params.id, 60);
    const status = req.body?.status;
    if (!['CONFIRMED', 'CANCELLED', 'COMPLETED'].includes(status)) {
      res.status(400).json({ error: 'Invalid appointment status.' });
      return;
    }
    const existing = await db.getAppointmentById(id);
    if (!existing) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }
    if (req.user?.role === 'doctor' && req.user?.doctorId && existing.doctorId !== req.user.doctorId) {
      res.status(403).json({ error: 'You can only update appointments for your own patients.' });
      return;
    }
    const updated = await db.updateAppointmentStatus(id, status);
    res.json({ appointment: updated });
  } catch {
    res.status(500).json({ error: 'Failed to update appointment status.' });
  }
});
