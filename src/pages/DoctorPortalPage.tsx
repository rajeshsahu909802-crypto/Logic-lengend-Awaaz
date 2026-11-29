import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Stethoscope,
  Clock,
  Plus,
  Trash2,
  Calendar,
  CheckCircle2,
  XCircle,
  LogOut,
  UserPlus,
  LogIn,
  Building2,
  IndianRupee,
  RefreshCw,
  Phone,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  Users,
  CalendarCheck,
} from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext.tsx';
import { awaazApi, DoctorInfo, DoctorSlot, AppointmentInfo } from '../services/api.ts';

const SPECIALIZATION_OPTIONS = [
  { en: 'General Physician', hi: 'जनरल फिजिशियन (सामान्य चिकित्सक)' },
  { en: 'Pediatrician', hi: 'बाल रोग विशेषज्ञ' },
  { en: 'Cardiologist', hi: 'हृदय रोग विशेषज्ञ' },
  { en: 'Gynecologist', hi: 'स्त्री एवं प्रसूति रोग विशेषज्ञ' },
  { en: 'Orthopedic', hi: 'हड्डी एवं जोड़ रोग विशेषज्ञ' },
];

const QUICK_SLOT_PRESETS: Array<{ time: string; period: 'Morning' | 'Afternoon' | 'Evening' }> = [
  { time: '09:00 AM', period: 'Morning' },
  { time: '10:00 AM', period: 'Morning' },
  { time: '11:00 AM', period: 'Morning' },
  { time: '11:30 AM', period: 'Morning' },
  { time: '12:30 PM', period: 'Afternoon' },
  { time: '02:00 PM', period: 'Afternoon' },
  { time: '04:00 PM', period: 'Afternoon' },
  { time: '05:30 PM', period: 'Evening' },
  { time: '06:30 PM', period: 'Evening' },
  { time: '07:30 PM', period: 'Evening' },
  { time: '08:30 PM', period: 'Evening' },
];

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function DoctorPortalPage() {
  const { user, loginUser, logoutUser, clinics, refreshClinics } = useAwaaz();

  // Auth mode: 'login' | 'register' | 'pending_approval'
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'pending_approval'>('login');
  const [loginPhone, setLoginPhone] = useState('9826055555');
  const [loginPassword, setLoginPassword] = useState('doctor123');

  // Register form state
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regSpec, setRegSpec] = useState('General Physician');
  const [regClinicId, setRegClinicId] = useState('');
  const [regFee, setRegFee] = useState('400');
  const [regExp, setRegExp] = useState('10');

  // Pending approval tracking state
  const [pendingDoctorInfo, setPendingDoctorInfo] = useState<{
    name: string;
    phone: string;
    specialization: string;
    clinicName?: string;
    approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  } | null>(null);
  const [checkingApproval, setCheckingApproval] = useState(false);

  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Doctor dashboard state
  const [doctorProfile, setDoctorProfile] = useState<DoctorInfo | null>(null);
  const [doctorAppointments, setDoctorAppointments] = useState<AppointmentInfo[]>([]);
  const [loadingPortal, setLoadingPortal] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  // Slot creation state
  const [customTimeInput, setCustomTimeInput] = useState('06:00 PM');
  const [customPeriod, setCustomPeriod] = useState<'Morning' | 'Afternoon' | 'Evening'>('Evening');
  const [savingSlots, setSavingSlots] = useState(false);

  // Profile availability editor state
  const [editFee, setEditFee] = useState<string>('300');
  const [editDays, setEditDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (clinics.length > 0 && !regClinicId) {
      setRegClinicId(clinics[0].id);
    }
  }, [clinics, regClinicId]);

  const loadDoctorDashboard = useCallback(async () => {
    if (!user || (user.role !== 'doctor' && user.role !== 'admin')) return;
    setLoadingPortal(true);
    try {
      const data = await awaazApi.fetchDoctorPortalMe();
      setDoctorProfile(data.doctor);
      setDoctorAppointments(data.appointments);
      setEditFee(String(data.doctor.consultationFee || 300));
      setEditDays(data.doctor.availableDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    } catch (err: any) {
      setStatusFeedback(
        err?.response?.data?.error ||
          'Could not load doctor profile. Please sign in with an approved doctor account.'
      );
    } finally {
      setLoadingPortal(false);
    }
  }, [user]);

  useEffect(() => {
    if (user && (user.role === 'doctor' || user.role === 'admin')) {
      loadDoctorDashboard();
    } else {
      setDoctorProfile(null);
      setDoctorAppointments([]);
    }
  }, [user, loadDoctorDashboard]);

  const showToast = (msg: string) => {
    setStatusFeedback(msg);
    setTimeout(() => {
      setStatusFeedback((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleDoctorLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const data = await awaazApi.login({ phone: loginPhone, password: loginPassword });
      if (data.user.role !== 'doctor' && data.user.role !== 'admin') {
        setAuthError('This mobile number is registered as a patient. Please use a Doctor account.');
        return;
      }
      loginUser(data.token, data.user);
    } catch (err: any) {
      const respData = err?.response?.data;
      if (respData?.approvalStatus === 'PENDING') {
        setPendingDoctorInfo({
          name: 'Registered Doctor',
          phone: loginPhone,
          specialization: 'Specialist',
          approvalStatus: 'PENDING',
        });
      }
      setAuthError(respData?.error || 'Invalid doctor credentials.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleQuickDemoDoctorLogin = async (phone: string, pass: string) => {
    setLoginPhone(phone);
    setLoginPassword(pass);
    setAuthError(null);
    setAuthLoading(true);
    try {
      const data = await awaazApi.login({ phone, password: pass });
      loginUser(data.token, data.user);
    } catch (err: any) {
      setAuthError(err?.response?.data?.error || 'Demo doctor sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDoctorRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!regClinicId) {
      setAuthError('Please select a clinic in Madhya Pradesh.');
      return;
    }
    setAuthLoading(true);
    try {
      const specObj =
        SPECIALIZATION_OPTIONS.find((s) => s.en === regSpec) || SPECIALIZATION_OPTIONS[0];
      const data = await awaazApi.registerDoctor({
        name: regName.trim().startsWith('Dr.') ? regName.trim() : `Dr. ${regName.trim()}`,
        phone: regPhone.trim(),
        password: regPassword,
        specialization: specObj.en,
        specializationHi: specObj.hi,
        clinicId: regClinicId,
        consultationFee: Number(regFee) || 350,
        experienceYears: Number(regExp) || 8,
      });

      const assignedClinic = clinics.find((c) => c.id === regClinicId);
      setPendingDoctorInfo({
        name: data.doctor.name,
        phone: data.phone,
        specialization: data.doctor.specialization,
        clinicName: assignedClinic ? `${assignedClinic.name} (${assignedClinic.city})` : data.doctor.clinicName,
        approvalStatus: data.approvalStatus || 'PENDING',
      });
      setLoginPhone(data.phone);
      setLoginPassword(regPassword);
      setAuthMode('pending_approval');
    } catch (err: any) {
      setAuthError(err?.response?.data?.error || 'Could not register doctor account.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCheckApprovalStatus = async (phoneToQuery?: string) => {
    const targetPhone = phoneToQuery || pendingDoctorInfo?.phone || loginPhone;
    if (!targetPhone) return;
    setCheckingApproval(true);
    setAuthError(null);
    try {
      const res = await awaazApi.checkDoctorApprovalStatus(targetPhone);
      setPendingDoctorInfo({
        name: res.name,
        phone: res.phone,
        specialization: res.doctor?.specialization || 'Doctor',
        clinicName: res.doctor?.clinicName
          ? `${res.doctor.clinicName} (${res.doctor.clinicCity})`
          : undefined,
        approvalStatus: res.approvalStatus,
      });
      if (res.approvalStatus === 'APPROVED') {
        await refreshClinics();
      }
    } catch (err: any) {
      setAuthError(err?.response?.data?.error || 'Could not check approval status.');
    } finally {
      setCheckingApproval(false);
    }
  };

  const handleAddSlot = async (timeStr: string, period: 'Morning' | 'Afternoon' | 'Evening') => {
    if (!doctorProfile) return;
    const formatted = timeStr.trim().toUpperCase();
    if (!formatted) return;

    const exists = doctorProfile.slots.some((s) => s.time.toUpperCase() === formatted);
    if (exists) {
      showToast(`Slot ${formatted} already exists in your schedule.`);
      return;
    }

    const updatedSlots: DoctorSlot[] = [
      ...doctorProfile.slots,
      { time: formatted, period, isAvailable: true },
    ];
    setSavingSlots(true);
    try {
      const updatedDoc = await awaazApi.updateDoctorPortalSlots(updatedSlots, doctorProfile.id);
      setDoctorProfile((prev) => (prev ? { ...prev, slots: updatedDoc.slots } : updatedDoc));
      await refreshClinics();
      showToast(`Added appointment slot: ${formatted} (${period})`);
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Failed to add appointment slot.');
    } finally {
      setSavingSlots(false);
    }
  };

  const handleCreateCustomSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleAddSlot(customTimeInput, customPeriod);
  };

  const handleRemoveSlot = async (timeToRemove: string) => {
    if (!doctorProfile) return;
    const updatedSlots = doctorProfile.slots.filter((s) => s.time !== timeToRemove);
    setSavingSlots(true);
    try {
      const updatedDoc = await awaazApi.updateDoctorPortalSlots(updatedSlots, doctorProfile.id);
      setDoctorProfile((prev) => (prev ? { ...prev, slots: updatedDoc.slots } : updatedDoc));
      await refreshClinics();
      showToast(`Removed slot ${timeToRemove}`);
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Failed to remove slot.');
    } finally {
      setSavingSlots(false);
    }
  };

  const handleToggleDay = (day: string) => {
    setEditDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSaveProfileSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorProfile) return;
    setSavingProfile(true);
    try {
      const updatedDoc = await awaazApi.updateDoctorPortalProfile({
        doctorId: doctorProfile.id,
        consultationFee: Number(editFee) || 300,
        availableDays: editDays,
      });
      setDoctorProfile((prev) =>
        prev
          ? {
              ...prev,
              consultationFee: updatedDoc.consultationFee,
              availableDays: updatedDoc.availableDays,
            }
          : updatedDoc
      );
      await refreshClinics();
      showToast('Availability days and consultation fee updated.');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Failed to update settings.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAppointmentStatusChange = async (
    id: string,
    status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED'
  ) => {
    try {
      await awaazApi.updateDoctorAppointmentStatus(id, status);
      await loadDoctorDashboard();
      showToast(`Appointment marked as ${status}.`);
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Could not update appointment status.');
    }
  };

  // If not logged in as an approved doctor
  if (!user || (user.role !== 'doctor' && user.role !== 'admin')) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
          {/* Left Hero & Demo Credentials Card */}
          <div className="lg:col-span-5 bg-gradient-to-br from-[#07132A] via-[#0B1B36] to-[#0A253B] text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-800/80 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-teal-500/20 border border-teal-400/30 text-teal-300 text-xs font-semibold mb-5">
                <Stethoscope className="w-4 h-4" />
                <span>Awaaz Verified Doctor Network · MP</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight mb-3 leading-tight">
                Doctor Portal &amp; Live Appointment Slots
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-6">
                Manage your clinic timings across Indore, Jabalpur, Bhopal, Gwalior, Ujjain, Rewa, Sagar, Ratlam, Dewas, Satna, and Chhindwara. New doctor registrations are verified by the Admin before activation.
              </p>

              {/* 3-Step Verification Workflow Summary */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 mb-6 space-y-2.5 text-xs">
                <div className="font-bold text-teal-300 uppercase tracking-wider text-[11px]">
                  How Doctor Onboarding Works
                </div>
                <div className="flex items-center gap-2.5 text-slate-200">
                  <span className="w-5 h-5 rounded-full bg-teal-500/20 text-teal-300 font-bold flex items-center justify-center text-[11px] shrink-0">
                    1
                  </span>
                  <span>Doctor registers profile &amp; clinic specialization</span>
                </div>
                <div className="flex items-center gap-2.5 text-slate-200">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 font-bold flex items-center justify-center text-[11px] shrink-0">
                    2
                  </span>
                  <span>Admin approves registration in Admin Console</span>
                </div>
                <div className="flex items-center gap-2.5 text-slate-200">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold flex items-center justify-center text-[11px] shrink-0">
                    3
                  </span>
                  <span>Doctor signs in &amp; creates bookable voice slots</span>
                </div>
              </div>
            </div>

            {/* Quick One-Click Demo Doctor Accounts (Pre-Approved) */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-400">
                  Pre-Approved Demo Doctors
                </span>
                <Sparkles className="w-4 h-4 text-teal-400" />
              </div>

              <button
                type="button"
                onClick={() => handleQuickDemoDoctorLogin('9826055555', 'doctor123')}
                className="w-full text-left p-3.5 rounded-xl bg-slate-800/80 hover:bg-teal-950/80 border border-slate-700 hover:border-teal-500/50 transition-all group"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-white group-hover:text-teal-300">
                    Dr. Rajeshwar Sharma (Indore)
                  </p>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 whitespace-nowrap">
                    Approved · 1-Click
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1 tabular-nums">
                  General Physician · Vijay Nagar · 9826055555
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoDoctorLogin('9826077777', 'doctor123')}
                className="w-full text-left p-3.5 rounded-xl bg-slate-800/80 hover:bg-teal-950/80 border border-slate-700 hover:border-teal-500/50 transition-all group"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-white group-hover:text-teal-300">
                    Dr. Alok Dubey (Jabalpur)
                  </p>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 whitespace-nowrap">
                    Approved · 1-Click
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1 tabular-nums">
                  General Physician · Wright Town · 9826077777
                </p>
              </button>
            </div>
          </div>

          {/* Right Auth & Registration Workflow Card */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col justify-between">
            <div>
              {/* Segmented Tab Switch */}
              <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError(null);
                  }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all min-h-[44px] whitespace-nowrap ${
                    authMode === 'login'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LogIn className="w-4 h-4" />
                  <span>Doctor Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError(null);
                  }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all min-h-[44px] whitespace-nowrap ${
                    authMode === 'register' || authMode === 'pending_approval'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Register New Doctor</span>
                </button>
              </div>

              {authError && (
                <div className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-950 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold text-amber-900">{authError}</p>
                      {authError.includes('PENDING') && (
                        <p className="text-amber-800">
                          Go to the <strong>Admin Console</strong> to approve this doctor account, then click &ldquo;Check Status&rdquo; or sign in.
                        </p>
                      )}
                    </div>
                  </div>
                  {authError.includes('PENDING') && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Link
                        to="/admin"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-800 text-white text-xs font-bold hover:bg-amber-900 transition-colors"
                      >
                        <span>Open Admin Console to Approve</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('pending_approval');
                          handleCheckApprovalStatus(loginPhone);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100 transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>View Approval Tracker</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {authMode === 'pending_approval' && pendingDoctorInfo ? (
                <div className="space-y-6 py-2">
                  <div
                    className={`p-6 rounded-2xl border ${
                      pendingDoctorInfo.approvalStatus === 'APPROVED'
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : pendingDoctorInfo.approvalStatus === 'REJECTED'
                        ? 'bg-rose-50/70 border-rose-200'
                        : 'bg-amber-50/70 border-amber-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold ${
                          pendingDoctorInfo.approvalStatus === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : pendingDoctorInfo.approvalStatus === 'REJECTED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>STATUS: {pendingDoctorInfo.approvalStatus}</span>
                      </span>
                      <span className="text-xs font-mono text-slate-500 tabular-nums">
                        +91 {pendingDoctorInfo.phone}
                      </span>
                    </div>

                    <h2 className="text-xl font-bold text-slate-900 font-display">
                      {pendingDoctorInfo.approvalStatus === 'APPROVED'
                        ? 'Admin Approved! You can now sign in.'
                        : pendingDoctorInfo.approvalStatus === 'REJECTED'
                        ? 'Registration Declined by Administrator'
                        : 'Registration Submitted — Awaiting Admin Approval'}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1">
                      <strong>{pendingDoctorInfo.name}</strong> · {pendingDoctorInfo.specialization}
                      {pendingDoctorInfo.clinicName ? ` · ${pendingDoctorInfo.clinicName}` : ''}
                    </p>

                    {/* 3-step visual progress bar */}
                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-white border border-emerald-200 flex items-center gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div>
                          <div className="font-bold text-slate-900">1. Registered</div>
                          <div className="text-[11px] text-slate-500">Details saved</div>
                        </div>
                      </div>
                      <div
                        className={`p-3 rounded-xl bg-white border flex items-center gap-2.5 ${
                          pendingDoctorInfo.approvalStatus === 'APPROVED'
                            ? 'border-emerald-200'
                            : 'border-amber-300'
                        }`}
                      >
                        {pendingDoctorInfo.approvalStatus === 'APPROVED' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Clock className="w-4 h-4 text-amber-600 shrink-0 animate-pulse" />
                        )}
                        <div>
                          <div className="font-bold text-slate-900">2. Admin Approval</div>
                          <div className="text-[11px] text-slate-500">
                            {pendingDoctorInfo.approvalStatus === 'APPROVED'
                              ? 'Verified by Admin'
                              : 'Waiting for Admin'}
                          </div>
                        </div>
                      </div>
                      <div
                        className={`p-3 rounded-xl bg-white border flex items-center gap-2.5 ${
                          pendingDoctorInfo.approvalStatus === 'APPROVED'
                            ? 'border-teal-300'
                            : 'border-slate-200 opacity-60'
                        }`}
                      >
                        <Stethoscope className="w-4 h-4 text-teal-700 shrink-0" />
                        <div>
                          <div className="font-bold text-slate-900">3. Doctor Login</div>
                          <div className="text-[11px] text-slate-500">Create time slots</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    {pendingDoctorInfo.approvalStatus === 'APPROVED' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('login');
                          setAuthError(null);
                        }}
                        className="flex-1 py-3.5 px-5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 min-h-[48px]"
                      >
                        <LogIn className="w-4 h-4" />
                        <span>Proceed to Doctor Sign In</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={checkingApproval}
                          onClick={() => handleCheckApprovalStatus()}
                          className="flex-1 py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 min-h-[48px]"
                        >
                          <RefreshCw
                            className={`w-4 h-4 ${checkingApproval ? 'animate-spin' : ''}`}
                          />
                          <span>
                            {checkingApproval
                              ? 'Checking Status...'
                              : 'Check Live Approval Status'}
                          </span>
                        </button>
                        <Link
                          to="/admin"
                          className="flex-1 py-3.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 min-h-[48px] text-center"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>Open Admin Console to Approve</span>
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              ) : authMode === 'login' ? (
                <form onSubmit={handleDoctorLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Doctor Mobile Number (10 Digits)
                    </label>
                    <input
                      type="tel"
                      required
                      value={loginPhone}
                      onChange={(e) => setLoginPhone(e.target.value)}
                      placeholder="9826055555"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-teal-600 tabular-nums min-h-[46px]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-teal-600 min-h-[46px]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3.5 px-5 bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm rounded-xl transition-colors min-h-[48px] flex items-center justify-center gap-2 shadow-xs"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{authLoading ? 'Verifying & Signing In...' : 'Sign In to Doctor Portal'}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleDoctorRegister} className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" />
                    <span>
                      New doctor registrations require <strong>Admin Approval</strong> in the Admin Console before login and slot creation are activated.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Doctor Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="Dr. Anjali Verma"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-teal-600 min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        10-Digit Mobile Number
                      </label>
                      <input
                        type="tel"
                        required
                        pattern="[6-9][0-9]{9}"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="9826011223"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-teal-600 tabular-nums min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Specialization
                      </label>
                      <select
                        value={regSpec}
                        onChange={(e) => setRegSpec(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-teal-600 min-h-[44px]"
                      >
                        {SPECIALIZATION_OPTIONS.map((s) => (
                          <option key={s.en} value={s.en}>
                            {s.en} ({s.hi})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Password (min 6 chars)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Create password"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-teal-600 min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Assigned Clinic (Madhya Pradesh)
                    </label>
                    <select
                      value={regClinicId}
                      onChange={(e) => setRegClinicId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-teal-600 min-h-[44px]"
                    >
                      {clinics.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.city} — {c.name} ({c.locality})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Consultation Fee (₹)
                      </label>
                      <input
                        type="number"
                        required
                        min={50}
                        max={5000}
                        value={regFee}
                        onChange={(e) => setRegFee(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-teal-600 tabular-nums min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Experience (Years)
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={60}
                        value={regExp}
                        onChange={(e) => setRegExp(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-teal-600 tabular-nums min-h-[44px]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3.5 px-5 bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm rounded-xl transition-colors min-h-[48px] flex items-center justify-center gap-2 shadow-xs"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>
                      {authLoading
                        ? 'Submitting for Admin Approval...'
                        : 'Submit Doctor Registration for Admin Approval'}
                    </span>
                  </button>
                </form>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>Are you a Clinic Administrator?</span>
              <Link
                to="/admin"
                className="font-bold text-teal-700 hover:text-teal-800 inline-flex items-center gap-1"
              >
                <span>Approve Doctors in Admin Console</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Logged-in Doctor Portal View
  const morningSlots = (doctorProfile?.slots || []).filter((s) => s.period === 'Morning');
  const afternoonSlots = (doctorProfile?.slots || []).filter((s) => s.period === 'Afternoon');
  const eveningSlots = (doctorProfile?.slots || []).filter((s) => s.period === 'Evening');
  const confirmedAppts = doctorAppointments.filter((a) => a.status === 'CONFIRMED').length;
  const completedAppts = doctorAppointments.filter((a) => a.status === 'COMPLETED').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Doctor Header Banner */}
      <div className="bg-gradient-to-r from-[#07132A] via-[#0B1C38] to-[#0D2B45] text-white rounded-3xl p-6 sm:p-8 shadow-lg border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>Admin Approved · Verified Doctor Console</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight">
            {doctorProfile?.name || user.name}
          </h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-slate-300">
            <span className="font-semibold text-teal-300">
              {doctorProfile?.specialization} ({doctorProfile?.specializationHi})
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                {doctorProfile?.clinicName} — {doctorProfile?.clinicLocality},{' '}
                {doctorProfile?.clinicCity}
              </span>
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="tabular-nums font-semibold text-emerald-300">
              ₹{doctorProfile?.consultationFee} / consultation
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start md:self-center">
          <button
            type="button"
            onClick={loadDoctorDashboard}
            disabled={loadingPortal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors min-h-[42px] whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingPortal ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={logoutUser}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-200 text-xs font-semibold transition-colors min-h-[42px] whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* 4 Responsive Doctor KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Active Time Slots</p>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900 font-mono tabular-nums mt-1">
              {doctorProfile?.slots.length || 0}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Upcoming Bookings</p>
            <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 font-mono tabular-nums mt-1">
              {confirmedAppts}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <CalendarCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Completed Visits</p>
            <p className="text-xl sm:text-2xl font-extrabold text-sky-700 font-mono tabular-nums mt-1">
              {completedAppts}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Consultation Fee</p>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900 font-mono tabular-nums mt-1">
              ₹{doctorProfile?.consultationFee || 300}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>
      </div>

      {statusFeedback && (
        <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 text-teal-900 text-xs sm:text-sm font-semibold flex items-center justify-between">
          <span>{statusFeedback}</span>
          <button
            type="button"
            onClick={() => setStatusFeedback(null)}
            className="text-xs font-bold text-teal-700 hover:underline ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Grid: Left = Create & Manage Appointment Slots, Right = Working Days & Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 cols: Appointment Slot Creator & Active Schedule */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-display flex items-center gap-2">
                <Clock className="w-5 h-5 text-teal-700" />
                <span>Create &amp; Manage Appointment Slots</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Slots created here are immediately available for patients booking via Voice Assistant or Find Clinics.
              </p>
            </div>
            <span className="inline-flex items-center px-3 py-1 rounded-lg bg-teal-50 text-teal-800 text-xs font-bold tabular-nums self-start sm:self-center">
              {doctorProfile?.slots.length || 0} Active Slots
            </span>
          </div>

          {/* Custom Time Slot Creator Form */}
          <form
            onSubmit={handleCreateCustomSlot}
            className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200/80 space-y-4"
          >
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Create New Appointment Slot
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Slot Time (e.g. 09:30 AM, 06:15 PM)
                </label>
                <input
                  type="text"
                  required
                  value={customTimeInput}
                  onChange={(e) => setCustomTimeInput(e.target.value)}
                  placeholder="06:00 PM"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold tabular-nums focus:outline-none focus:border-teal-600 min-h-[42px]"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Session Period
                </label>
                <select
                  value={customPeriod}
                  onChange={(e) =>
                    setCustomPeriod(e.target.value as 'Morning' | 'Afternoon' | 'Evening')
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium focus:outline-none focus:border-teal-600 min-h-[42px]"
                >
                  <option value="Morning">Morning (सुबह)</option>
                  <option value="Afternoon">Afternoon (दोपहर)</option>
                  <option value="Evening">Evening (शाम)</option>
                </select>
              </div>

              <div className="sm:col-span-3 flex items-end">
                <button
                  type="submit"
                  disabled={savingSlots}
                  className="w-full py-2.5 px-4 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl transition-colors min-h-[42px] flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Slot</span>
                </button>
              </div>
            </div>

            {/* Quick 1-Click Preset Slot Chips */}
            <div className="pt-3 border-t border-slate-200/70">
              <span className="block text-[11px] font-semibold text-slate-500 mb-2">
                Quick 1-Click Preset Slots (Tap to add immediately):
              </span>
              <div className="flex flex-wrap gap-2">
                {QUICK_SLOT_PRESETS.map((preset) => {
                  const alreadyAdded = doctorProfile?.slots.some(
                    (s) => s.time.toUpperCase() === preset.time
                  );
                  return (
                    <button
                      key={preset.time}
                      type="button"
                      disabled={savingSlots || alreadyAdded}
                      onClick={() => handleAddSlot(preset.time, preset.period)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold tabular-nums transition-all flex items-center gap-1 min-h-[34px] ${
                        alreadyAdded
                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-white border border-slate-300 text-slate-700 hover:border-teal-600 hover:text-teal-700 shadow-2xs'
                      }`}
                    >
                      <Plus className="w-3 h-3" />
                      <span>{preset.time}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </form>

          {/* Active Slots Grouped by Period */}
          <div className="space-y-5">
            {[
              {
                label: 'Morning Slots (सुबह)',
                items: morningSlots,
                badgeColor: 'bg-amber-50 text-amber-900 border-amber-200',
              },
              {
                label: 'Afternoon Slots (दोपहर)',
                items: afternoonSlots,
                badgeColor: 'bg-sky-50 text-sky-900 border-sky-200',
              },
              {
                label: 'Evening Slots (शाम)',
                items: eveningSlots,
                badgeColor: 'bg-indigo-50 text-indigo-900 border-indigo-200',
              },
            ].map((group) => (
              <div key={group.label} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {group.label}
                  </h3>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {group.items.length} slots
                  </span>
                </div>
                {group.items.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2.5 px-3.5 rounded-xl bg-slate-50 border border-dashed border-slate-200">
                    No slots configured for this session.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2.5">
                    {group.items.map((slot) => (
                      <div
                        key={slot.time}
                        className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs font-bold tabular-nums ${group.badgeColor}`}
                      >
                        <Clock className="w-3.5 h-3.5 opacity-75" />
                        <span>{slot.time}</span>
                        <button
                          type="button"
                          disabled={savingSlots}
                          onClick={() => handleRemoveSlot(slot.time)}
                          title={`Delete ${slot.time} slot`}
                          className="p-1 rounded-lg hover:bg-black/10 text-current transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right 4 cols: Working Days & Consultation Fee Settings */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5 self-start">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900 font-display flex items-center gap-2">
              <Calendar className="w-5 h-5 text-teal-700" />
              <span>Clinic Schedule &amp; Fee</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Customize your weekly working days and consultation fee.
            </p>
          </div>

          <form onSubmit={handleSaveProfileSettings} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Available Working Days
              </label>
              <div className="grid grid-cols-4 gap-2">
                {WEEK_DAYS.map((day) => {
                  const active = editDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => handleToggleDay(day)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all min-h-[40px] ${
                        active
                          ? 'bg-teal-700 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Consultation Fee (₹ INR)
              </label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  min={50}
                  max={5000}
                  required
                  value={editFee}
                  onChange={(e) => setEditFee(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm font-bold tabular-nums focus:outline-none focus:border-teal-600 min-h-[44px]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors min-h-[44px]"
            >
              {savingProfile ? 'Saving Changes...' : 'Save Availability Settings'}
            </button>
          </form>
        </div>
      </div>

      {/* Patient Appointments Booked with this Doctor */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 font-display">
              My Patient Appointments ({doctorAppointments.length})
            </h2>
            <p className="text-xs text-slate-500">
              Real-time bookings scheduled with you via Awaaz Voice Assistant or Web.
            </p>
          </div>
        </div>

        {doctorAppointments.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-sm">
            No patient appointments booked for your slots yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-3">Booking ID</th>
                  <th className="py-3 px-3">Patient</th>
                  <th className="py-3 px-3">Date &amp; Slot</th>
                  <th className="py-3 px-3">Channel</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {doctorAppointments.map((appt) => (
                  <tr key={appt.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-3 font-mono font-bold text-slate-700 tabular-nums">
                      {appt.bookingId}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-bold text-slate-900">{appt.patientName}</div>
                      <div className="text-xs text-slate-500 inline-flex items-center gap-1 tabular-nums">
                        <Phone className="w-3 h-3" />
                        <span>{appt.patientPhone}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 tabular-nums">
                      <div className="font-bold text-slate-900">{appt.appointmentDate}</div>
                      <div className="text-xs font-semibold text-teal-700">
                        {appt.appointmentTime}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700">
                        {appt.bookedVia}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                          appt.status === 'CONFIRMED'
                            ? 'bg-emerald-50 text-emerald-800'
                            : appt.status === 'COMPLETED'
                            ? 'bg-sky-50 text-sky-800'
                            : 'bg-rose-50 text-rose-800'
                        }`}
                      >
                        {appt.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {appt.status !== 'COMPLETED' && (
                          <button
                            type="button"
                            onClick={() => handleAppointmentStatusChange(appt.id, 'COMPLETED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Complete</span>
                          </button>
                        )}
                        {appt.status !== 'CANCELLED' && (
                          <button
                            type="button"
                            onClick={() => handleAppointmentStatusChange(appt.id, 'CANCELLED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold transition-colors"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Cancel</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
