import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ShieldCheck,
  Building2,
  Stethoscope,
  CalendarCheck,
  Plus,
  Trash2,
  LogOut,
  CheckCircle2,
  XCircle,
  Clock,
  LayoutDashboard,
  Users,
  Activity,
  DollarSign,
  Search,
} from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext.tsx';
import {
  awaazApi,
  ClinicInfo,
  DoctorInfo,
  AppointmentInfo,
} from '../services/api.ts';

interface AdminStats {
  totalClinics: number;
  totalDoctors: number;
  pendingDoctorsCount?: number;
  totalAppointments: number;
  confirmedCount: number;
  cancelledCount: number;
  voiceBookingsCount: number;
}

const MONTHLY_ACTIVITY = [
  { month: 'Jan', appointments: 42, cancelled: 4, revenue: 32 },
  { month: 'Feb', appointments: 58, cancelled: 6, revenue: 44 },
  { month: 'Mar', appointments: 51, cancelled: 5, revenue: 39 },
  { month: 'Apr', appointments: 76, cancelled: 7, revenue: 62 },
  { month: 'May', appointments: 68, cancelled: 5, revenue: 55 },
  { month: 'Jun', appointments: 84, cancelled: 8, revenue: 70 },
  { month: 'Jul', appointments: 72, cancelled: 6, revenue: 58 },
  { month: 'Aug', appointments: 90, cancelled: 7, revenue: 78 },
  { month: 'Sep', appointments: 65, cancelled: 4, revenue: 52 },
  { month: 'Oct', appointments: 79, cancelled: 6, revenue: 64 },
  { month: 'Nov', appointments: 95, cancelled: 5, revenue: 85 },
  { month: 'Dec', appointments: 88, cancelled: 6, revenue: 76 },
];

export function AdminDashboardPage() {
  const { user, loginUser, logoutUser, refreshClinics, refreshAppointments } = useAwaaz();

  const [bootstrapChecking, setBootstrapChecking] = useState<boolean>(true);
  const [adminBootstrapped, setAdminBootstrapped] = useState<boolean>(false);

  // Admin auth / bootstrap form fields
  const [adminName, setAdminName] = useState<string>('Awaaz Clinic Administrator');
  const [adminPhone, setAdminPhone] = useState<string>('9999900000');
  const [adminPassword, setAdminPassword] = useState<string>('admin123');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState<boolean>(false);

  // Admin navigation view
  const [activeSection, setActiveSection] = useState<
    'OVERVIEW' | 'APPROVALS' | 'APPOINTMENTS' | 'CLINICS' | 'DOCTORS'
  >('OVERVIEW');
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [adminToast, setAdminToast] = useState<string | null>(null);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [adminClinics, setAdminClinics] = useState<ClinicInfo[]>([]);
  const [adminDoctors, setAdminDoctors] = useState<DoctorInfo[]>([]);
  const [adminAppointments, setAdminAppointments] = useState<AppointmentInfo[]>([]);
  const [loadingDashboard, setLoadingDashboard] = useState<boolean>(false);

  // New Clinic Form
  const [clinicName, setClinicName] = useState<string>('');
  const [clinicAddress, setClinicAddress] = useState<string>('');
  const [clinicCity, setClinicCity] = useState<string>('Indore');
  const [clinicLocality, setClinicLocality] = useState<string>('');
  const [clinicPhone, setClinicPhone] = useState<string>('+91 731-2550900');

  // New Doctor Form
  const [docName, setDocName] = useState<string>('');
  const [docSpec, setDocSpec] = useState<string>('General Physician');
  const [docSpecHi, setDocSpecHi] = useState<string>('जनरल फिजिशियन');
  const [docClinicId, setDocClinicId] = useState<string>('clinic-1');
  const [docFee, setDocFee] = useState<number>(300);

  // Slot Management
  const [newSlotByDoc, setNewSlotByDoc] = useState<Record<string, string>>({});

  const isAdminAuthenticated = Boolean(user && user.role === 'admin');

  const showAdminNotice = (msg: string) => {
    setAdminToast(msg);
    setTimeout(() => {
      setAdminToast((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const loadBootstrapStatus = useCallback(async () => {
    setBootstrapChecking(true);
    try {
      const status = await awaazApi.checkAdminBootstrap();
      setAdminBootstrapped(status.adminBootstrapped);
    } catch {
      setAdminBootstrapped(false);
    } finally {
      setBootstrapChecking(false);
    }
  }, []);

  const loadDashboardData = useCallback(async () => {
    if (!isAdminAuthenticated) return;
    setLoadingDashboard(true);
    try {
      const data = await awaazApi.fetchAdminDashboard();
      setStats(data.stats);
      setAdminClinics(data.clinics);
      setAdminDoctors(data.doctors);
      setAdminAppointments(data.appointments);
      if (data.clinics?.length > 0 && !docClinicId) {
        setDocClinicId(data.clinics[0].id);
      }
    } catch (err) {
      console.error('Failed to load admin dashboard:', err);
    } finally {
      setLoadingDashboard(false);
    }
  }, [docClinicId, isAdminAuthenticated]);

  useEffect(() => {
    loadBootstrapStatus();
  }, [loadBootstrapStatus]);

  useEffect(() => {
    if (isAdminAuthenticated) {
      loadDashboardData();
    }
  }, [isAdminAuthenticated, loadDashboardData]);

  const handleFirstRunClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await awaazApi.claimFirstRunAdmin({
        name: adminName,
        phone: adminPhone,
        password: adminPassword,
      });
      loginUser(res.token, res.user);
      setAdminBootstrapped(true);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Could not complete first-run admin setup.';
      setAuthError(msg);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await awaazApi.login({
        phone: adminPhone,
        password: adminPassword,
      });
      if (res.user?.role !== 'admin') {
        setAuthError('This account does not have administrator privileges.');
        return;
      }
      loginUser(res.token, res.user);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Invalid administrator credentials.';
      setAuthError(msg);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleQuickDemoAdminLogin = async () => {
    setAdminPhone('9999900000');
    setAdminPassword('admin123');
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await awaazApi.login({
        phone: '9999900000',
        password: 'admin123',
      });
      loginUser(res.token, res.user);
    } catch {
      // Fallback: claim if not yet seeded
      try {
        const claimed = await awaazApi.claimFirstRunAdmin({
          name: 'Awaaz Clinic Administrator',
          phone: '9999900000',
          password: 'admin123',
        });
        loginUser(claimed.token, claimed.user);
      } catch (err: unknown) {
        const msg =
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
          'Demo admin login failed.';
        setAuthError(msg);
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleDoctorApproval = async (
    doc: DoctorInfo,
    approvalStatus: 'APPROVED' | 'REJECTED'
  ) => {
    try {
      await awaazApi.updateAdminDoctorApproval(doc.id, approvalStatus);
      showAdminNotice(
        approvalStatus === 'APPROVED'
          ? `Approved ${doc.name}! They can now sign in to the Doctor Portal and receive patient bookings.`
          : `Declined registration for ${doc.name}.`
      );
      await loadDashboardData();
      await refreshClinics();
    } catch (err) {
      console.error('Failed to update doctor approval:', err);
    }
  };

  const handleCreateClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clinicName || !clinicAddress || !clinicLocality) return;
    try {
      await awaazApi.addAdminClinic({
        name: clinicName,
        address: clinicAddress,
        city: clinicCity,
        locality: clinicLocality,
        contactNumber: clinicPhone,
      });
      setClinicName('');
      setClinicAddress('');
      setClinicLocality('');
      showAdminNotice('New clinic added to Madhya Pradesh network.');
      await loadDashboardData();
      await refreshClinics();
    } catch (err) {
      console.error('Failed to add clinic:', err);
    }
  };

  const handleDeleteClinic = async (id: string) => {
    try {
      await awaazApi.deleteAdminClinic(id);
      await loadDashboardData();
      await refreshClinics();
    } catch (err) {
      console.error('Failed to delete clinic:', err);
    }
  };

  const handleCreateDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName || !docClinicId) return;
    try {
      await awaazApi.addAdminDoctor({
        name: docName,
        specialization: docSpec,
        specializationHi: docSpecHi,
        clinicId: docClinicId,
        consultationFee: docFee,
        experienceYears: 12,
      });
      setDocName('');
      showAdminNotice('Doctor added and approved.');
      await loadDashboardData();
      await refreshClinics();
    } catch (err) {
      console.error('Failed to add doctor:', err);
    }
  };

  const handleAddDoctorSlot = async (doc: DoctorInfo) => {
    const newTime = (newSlotByDoc[doc.id] || '').trim();
    if (!newTime) return;
    if (doc.slots.some((s) => s.time.toLowerCase() === newTime.toLowerCase())) return;

    const isMorning = newTime.toUpperCase().includes('AM');
    const updatedSlots = [
      ...doc.slots,
      {
        time: newTime,
        period: (isMorning ? 'Morning' : 'Evening') as 'Morning' | 'Evening',
      },
    ];
    try {
      await awaazApi.updateAdminDoctorSlots(doc.id, updatedSlots);
      setNewSlotByDoc((prev) => ({ ...prev, [doc.id]: '' }));
      await loadDashboardData();
      await refreshClinics();
    } catch (err) {
      console.error('Failed to add slot:', err);
    }
  };

  const handleRemoveDoctorSlot = async (doc: DoctorInfo, timeToRemove: string) => {
    const updatedSlots = doc.slots.filter((s) => s.time !== timeToRemove);
    try {
      await awaazApi.updateAdminDoctorSlots(doc.id, updatedSlots);
      await loadDashboardData();
      await refreshClinics();
    } catch (err) {
      console.error('Failed to remove slot:', err);
    }
  };

  const handleStatusChange = async (
    id: string,
    status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED'
  ) => {
    try {
      await awaazApi.updateAdminAppointmentStatus(id, status);
      await loadDashboardData();
      await refreshAppointments();
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const pendingDoctors = useMemo(() => {
    return adminDoctors.filter((d) => d.approvalStatus === 'PENDING');
  }, [adminDoctors]);

  const totalRevenue = useMemo(() => {
    return adminAppointments
      .filter((a) => a.status !== 'CANCELLED')
      .reduce((acc, a) => acc + (a.consultationFee || 300), 0);
  }, [adminAppointments]);

  const filteredAppointments = useMemo(() => {
    if (!searchFilter.trim()) return adminAppointments;
    const q = searchFilter.toLowerCase();
    return adminAppointments.filter(
      (a) =>
        a.patientName.toLowerCase().includes(q) ||
        a.bookingId.toLowerCase().includes(q) ||
        a.doctorName.toLowerCase().includes(q) ||
        a.clinicName.toLowerCase().includes(q) ||
        a.specialization.toLowerCase().includes(q)
    );
  }, [adminAppointments, searchFilter]);

  if (bootstrapChecking) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-12 text-center text-sm text-slate-500">
        Verifying administrator security status...
      </div>
    );
  }

  if (!isAdminAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 space-y-6 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>

          {!adminBootstrapped ? (
            <>
              <div>
                <p className="text-xs font-semibold text-teal-700 mb-1">
                  FIRST-RUN ADMIN SETUP
                </p>
                <h1 className="text-2xl font-bold text-slate-900 font-display">
                  Claim Administrator Account
                </h1>
                <p className="text-xs text-slate-600 mt-1">
                  No administrator password has been configured yet. Create your administrator password now to unlock the CareSync / Awaaz Hospital Admin Dashboard.
                </p>
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                  {authError}
                </div>
              )}

              <form onSubmit={handleFirstRunClaim} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Administrator Name
                  </label>
                  <input
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl min-h-[44px]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    10-Digit Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={adminPhone}
                    onChange={(e) => setAdminPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl font-mono tabular-nums min-h-[44px]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Choose Admin Password (min 6 characters)
                  </label>
                  <input
                    type="password"
                    placeholder="Enter strong password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl min-h-[44px]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 bg-teal-700 text-white text-sm font-semibold rounded-xl hover:bg-teal-800 transition-colors min-h-[48px]"
                >
                  {authSubmitting ? 'Setting up Admin...' : 'Claim Admin & Open Dashboard'}
                </button>
              </form>
            </>
          ) : (
            <>
              <div>
                <p className="text-xs font-semibold text-teal-700 mb-1">
                  ROLE-BASED ACCESS CONTROL
                </p>
                <h1 className="text-2xl font-bold text-slate-900 font-display">
                  Administrator Sign In
                </h1>
                <p className="text-xs text-slate-600 mt-1">
                  Sign in with your claimed administrator mobile number and password (or configured environment ADMIN_PASSCODE).
                </p>
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                  {authError}
                </div>
              )}

              {/* 1-Click Demo Admin Login Card */}
              <div className="p-3.5 rounded-2xl bg-slate-900 text-white space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-400">
                    Instant Demo Admin Access
                  </span>
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                    9999900000 / admin123
                  </span>
                </div>
                <button
                  type="button"
                  disabled={authSubmitting}
                  onClick={handleQuickDemoAdminLogin}
                  className="w-full py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition-colors min-h-[40px]"
                >
                  1-Click Sign In as Administrator
                </button>
              </div>

              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Administrator Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={adminPhone}
                    onChange={(e) => setAdminPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl font-mono tabular-nums min-h-[44px]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Admin Password
                  </label>
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl min-h-[44px]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 bg-slate-900 text-white text-sm font-semibold rounded-xl hover:bg-slate-800 transition-colors min-h-[48px]"
                >
                  {authSubmitting ? 'Signing In...' : 'Sign In to Admin Console'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    );
  }

  const navMenu = [
    {
      id: 'OVERVIEW' as const,
      label: 'Dashboard Overview',
      icon: LayoutDashboard,
      badge: null,
      urgent: false,
    },
    {
      id: 'APPROVALS' as const,
      label: 'Doctor Approvals',
      icon: ShieldCheck,
      badge: pendingDoctors.length,
      urgent: pendingDoctors.length > 0,
    },
    {
      id: 'APPOINTMENTS' as const,
      label: 'Appointments',
      icon: CalendarCheck,
      badge: adminAppointments.length,
      urgent: false,
    },
    {
      id: 'DOCTORS' as const,
      label: 'Doctors & Slots',
      icon: Stethoscope,
      badge: adminDoctors.length,
      urgent: false,
    },
    {
      id: 'CLINICS' as const,
      label: 'Clinics & Departments',
      icon: Building2,
      badge: adminClinics.length,
      urgent: false,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      {/* Screenshot #4 CareSync-Style Split Layout: Dark Navy Left Sidebar + Main Analytics & Operations Canvas */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12 min-h-[780px]">
        {/* DARK NAVY SIDEBAR (3 cols on lg) */}
        <aside className="lg:col-span-3 bg-[#111927] text-slate-300 p-5 sm:p-6 flex flex-col justify-between">
          <div className="space-y-6 lg:space-y-8">
            {/* Brand Lockup */}
            <div className="flex items-center justify-between pb-4 lg:pb-5 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-sky-500 flex items-center justify-center text-slate-950 font-extrabold text-lg font-display">
                  A
                </div>
                <div>
                  <div className="text-lg font-bold text-white font-display tracking-tight">
                    Awaaz CareSync
                  </div>
                  <div className="text-[11px] text-teal-400 font-mono">
                    ADMINISTRATION · MP
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={logoutUser}
                className="lg:hidden px-3 py-1.5 rounded-xl bg-slate-800 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>

            {/* Sidebar Navigation (Vertical on desktop, horizontal scrollable pills on mobile/tablet) */}
            <div className="space-y-1.5">
              <div className="hidden lg:block text-[11px] font-semibold text-slate-500 px-3 mb-2">
                MAIN MENU
              </div>
              <div className="flex lg:flex-col gap-2 overflow-x-auto pb-1 lg:pb-0">
                {navMenu.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveSection(item.id)}
                      className={`px-3.5 py-2.5 lg:py-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-3 transition-colors whitespace-nowrap shrink-0 lg:w-full ${
                        active
                          ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                          : 'text-slate-400 hover:bg-slate-800/70 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge !== null && (
                        <span
                          className={`px-2 py-0.5 rounded-md font-mono text-[11px] tabular-nums ${
                            item.urgent
                              ? 'bg-amber-500 text-slate-950 font-extrabold'
                              : 'bg-slate-800 text-slate-200'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Admin Profile Footer (Desktop) */}
          <div className="hidden lg:block pt-6 border-t border-slate-800 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-teal-600 text-white font-bold text-xs flex items-center justify-center">
                AD
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {user?.name || 'Admin'}
                </div>
                <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                  +91 {user?.phone}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={logoutUser}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-xs font-semibold text-slate-200 flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* MAIN CONTENT VIEWPORT (9 cols on lg) */}
        <div className="lg:col-span-9 bg-slate-50/70 p-4 sm:p-8 space-y-6 overflow-y-auto">
          {/* Top Bar inside Admin Dashboard matching Screenshot 4 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-4">
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 font-display">
                Welcome back, {user?.name || 'Admin'}!
              </h1>
              <p className="text-xs text-slate-500">
                Here is today’s voice &amp; clinic appointment activity summary across Madhya Pradesh.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Search bookings or doctors..."
                  className="pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-teal-600 w-full sm:w-56"
                />
              </div>
              <button
                type="button"
                onClick={() => setActiveSection('APPROVALS')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                  pendingDoctors.length > 0
                    ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Approvals ({pendingDoctors.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('CLINICS')}
                className="px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors whitespace-nowrap"
              >
                + Add Clinic
              </button>
            </div>
          </div>

          {adminToast && (
            <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 text-teal-900 text-xs sm:text-sm font-semibold flex items-center justify-between">
              <span>{adminToast}</span>
              <button
                type="button"
                onClick={() => setAdminToast(null)}
                className="text-xs font-bold text-teal-700 hover:underline ml-3"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Pending Doctor Registrations Alert Banner (Always visible when pendingDoctors.length > 0) */}
          {pendingDoctors.length > 0 && activeSection !== 'APPROVALS' && (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-extrabold tabular-nums">
                    {pendingDoctors.length} PENDING
                  </span>
                  <h2 className="text-sm sm:text-base font-bold text-amber-950 font-display">
                    New Doctor Registrations Waiting for Admin Approval
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('APPROVALS')}
                  className="text-xs font-bold text-amber-900 hover:underline self-start sm:self-center"
                >
                  Open Full Approvals Queue →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pendingDoctors.map((doc) => (
                  <div
                    key={doc.id}
                    className="bg-white border border-amber-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-slate-900 text-sm">
                        {doc.name} · <span className="text-teal-700">{doc.specialization}</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {doc.clinicName} ({doc.clinicCity}) · Fee: ₹{doc.consultationFee}
                        {doc.phone ? ` · Mobile: ${doc.phone}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDoctorApproval(doc, 'APPROVED')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 transition-colors min-h-[36px]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDoctorApproval(doc, 'REJECTED')}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold inline-flex items-center gap-1 transition-colors min-h-[36px]"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4 KPI Summary Cards matching Screenshot 4 ("Total Patients", "Appointments", "Active Clinics", "Consultation Value") */}
          {stats && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Voice Bookings</span>
                  <span className="text-emerald-700 font-mono font-semibold">+100% Voice</span>
                </div>
                <div className="flex items-end justify-between">
                  <div className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
                    {stats.voiceBookingsCount}
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('APPOINTMENTS')}
                  className="text-[11px] font-semibold text-teal-700 hover:underline text-left"
                >
                  View voice patient records →
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Appointments</span>
                  <span className="text-emerald-700 font-mono font-semibold">
                    {stats.confirmedCount} active
                  </span>
                </div>
                <div className="flex items-end justify-between">
                  <div className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
                    {stats.totalAppointments}
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
                    <CalendarCheck className="w-4 h-4" />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('APPOINTMENTS')}
                  className="text-[11px] font-semibold text-sky-700 hover:underline text-left"
                >
                  View all appointments →
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Active Specialists</span>
                  <span className="text-teal-700 font-mono font-semibold">
                    {stats.totalClinics} clinics
                  </span>
                </div>
                <div className="flex items-end justify-between">
                  <div className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
                    {stats.totalDoctors}
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                    <Activity className="w-4 h-4" />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('DOCTORS')}
                  className="text-[11px] font-semibold text-amber-800 hover:underline text-left"
                >
                  Manage doctor slots →
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Demo Consult Value</span>
                  <span className="text-slate-500 font-mono">INR (₹)</span>
                </div>
                <div className="flex items-end justify-between">
                  <div className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
                    ₹{totalRevenue.toLocaleString('en-IN')}
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                    <DollarSign className="w-4 h-4" />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('CLINICS')}
                  className="text-[11px] font-semibold text-indigo-700 hover:underline text-left"
                >
                  View clinic network →
                </button>
              </div>
            </div>
          )}

          {loadingDashboard ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading hospital activity overview...
            </div>
          ) : activeSection === 'OVERVIEW' ? (
            <>
              {/* Row 2: Hospital Activity Overview Bar Chart + Patients by Region matching Screenshot 4 */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* Hospital Activity Overview Bar + Line Chart */}
                <div className="xl:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 font-display">
                        Hospital Activity Overview
                      </h2>
                      <p className="text-xs text-slate-500">
                        Voice Appointments vs Consultation Capacity (Demo Metrics)
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-teal-500 inline-block" />
                        Appointments
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-indigo-600 inline-block" />
                        Voice Trend
                      </span>
                    </div>
                  </div>

                  {/* Bar chart container */}
                  <div className="h-44 pt-4 flex items-end justify-between gap-2 border-b border-slate-100 px-2">
                    {MONTHLY_ACTIVITY.map((m) => (
                      <div
                        key={m.month}
                        className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                      >
                        <div className="w-full flex items-end justify-center gap-1 h-32">
                          <div
                            style={{ height: `${m.appointments}%` }}
                            className="w-2.5 sm:w-3.5 rounded-t-md bg-teal-500 transition-all"
                            title={`${m.month}: ${m.appointments} bookings`}
                          />
                        </div>
                        <span className="text-[10px] font-mono text-slate-500">
                          {m.month}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Patients by Region (Indore, Bhopal, Ujjain) */}
                <div className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 font-display">
                      Patients by Region
                    </h2>
                    <p className="text-xs text-slate-500">
                      Madhya Pradesh Demo Clinic Distribution
                    </p>
                  </div>

                  <div className="space-y-3">
                    {[
                      { city: 'Indore (Vijay Nagar, Palasia)', pct: 34 },
                      { city: 'Jabalpur (Napier Town, Wright Town)', pct: 22 },
                      { city: 'Bhopal (MP Nagar, Arera)', pct: 16 },
                      { city: 'Gwalior & Ujjain (Lashkar, Freeganj)', pct: 15 },
                      { city: 'Rewa, Sagar, Satna & Chhindwara', pct: 13 },
                    ].map((reg) => (
                      <div key={reg.city} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>{reg.city}</span>
                          <span className="font-mono tabular-nums">{reg.pct}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            style={{ width: `${reg.pct}%` }}
                            className="h-full bg-slate-900 rounded-full"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-600">
                    Primary voice language: <strong>Hindi & Hinglish (hi-IN)</strong>
                  </div>
                </div>
              </div>

              {/* Row 3: Top Treatments / Specializations & Top Doctors matching Screenshot 4 */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* Top Specializations */}
                <div className="xl:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900 font-display">
                      Top Treatments & Specializations
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('CLINICS')}
                      className="text-xs font-semibold text-teal-700 hover:underline"
                    >
                      Manage →
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 text-xs">
                    {adminDoctors.slice(0, 5).map((doc) => (
                      <div
                        key={doc.id}
                        className="py-2.5 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-bold text-slate-900">
                            {doc.specialization}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {doc.specializationHi}
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <div className="font-bold text-slate-900">
                            ₹{doc.consultationFee}
                          </div>
                          <div className="text-[11px] text-emerald-700">
                            {doc.slots.length} Slots Open
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Top Doctors */}
                <div className="xl:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900 font-display">
                      Top Doctors
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('DOCTORS')}
                      className="text-xs font-semibold text-teal-700 hover:underline"
                    >
                      Edit Slots →
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 text-xs">
                    {adminDoctors.slice(0, 5).map((doc) => (
                      <div
                        key={doc.id}
                        className="py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-800 font-bold flex items-center justify-center shrink-0">
                            {doc.name
                              .replace('Dr.', '')
                              .trim()
                              .split(' ')
                              .map((n) => n[0])
                              .join('')
                              .slice(0, 2)}
                          </div>
                          <div className="truncate">
                            <div className="font-bold text-slate-900 truncate">
                              {doc.name}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {doc.clinicName} · {doc.clinicLocality}
                            </div>
                          </div>
                        </div>
                        <div className="font-mono font-bold text-amber-700 shrink-0 tabular-nums">
                          ★ 4.8
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Row 4: Appointments by Department Donut + Recent Appointments Table matching Screenshot 4 */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* Donut Chart */}
                <div className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-4">
                  <h2 className="text-base font-bold text-slate-900 font-display">
                    Appointments by Department
                  </h2>
                  <div className="flex items-center justify-center py-2">
                    <svg className="w-36 h-36" viewBox="0 0 42 42">
                      <circle
                        cx="21"
                        cy="21"
                        r="15.915"
                        fill="transparent"
                        stroke="#14B8A6"
                        strokeWidth="6"
                        strokeDasharray="45 55"
                        strokeDashoffset="25"
                      />
                      <circle
                        cx="21"
                        cy="21"
                        r="15.915"
                        fill="transparent"
                        stroke="#0284C7"
                        strokeWidth="6"
                        strokeDasharray="25 75"
                        strokeDashoffset="80"
                      />
                      <circle
                        cx="21"
                        cy="21"
                        r="15.915"
                        fill="transparent"
                        stroke="#F59E0B"
                        strokeWidth="6"
                        strokeDasharray="18 82"
                        strokeDashoffset="55"
                      />
                      <circle
                        cx="21"
                        cy="21"
                        r="15.915"
                        fill="transparent"
                        stroke="#6366F1"
                        strokeWidth="6"
                        strokeDasharray="12 88"
                        strokeDashoffset="37"
                      />
                    </svg>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
                      General Med (45%)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
                      Pediatrics (25%)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      Cardiology (18%)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                      Orthopedics (12%)
                    </span>
                  </div>
                </div>

                {/* Recent Appointments Table with working Confirm / Cancel actions */}
                <div className="xl:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900 font-display">
                      Recent Patient Appointments ({filteredAppointments.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('APPOINTMENTS')}
                      className="text-xs font-semibold text-teal-700 hover:underline"
                    >
                      Full Table →
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                          <th className="py-2.5 px-2">Booking ID</th>
                          <th className="py-2.5 px-2">Patient</th>
                          <th className="py-2.5 px-2">Doctor</th>
                          <th className="py-2.5 px-2">Date & Time</th>
                          <th className="py-2.5 px-2">Status</th>
                          <th className="py-2.5 px-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {filteredAppointments.slice(0, 6).map((appt) => (
                          <tr key={appt.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-2 font-mono font-bold text-teal-800 tabular-nums">
                              {appt.bookingId}
                            </td>
                            <td className="py-2.5 px-2">
                              <div className="font-semibold text-slate-900">
                                {appt.patientName}
                              </div>
                              <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                                +91 {appt.patientPhone}
                              </div>
                            </td>
                            <td className="py-2.5 px-2">
                              <div className="font-semibold text-slate-900">
                                {appt.doctorName}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {appt.specialization}
                              </div>
                            </td>
                            <td className="py-2.5 px-2 font-mono text-slate-800 tabular-nums">
                              {appt.appointmentDate} · {appt.appointmentTime}
                            </td>
                            <td className="py-2.5 px-2 font-semibold">
                              {appt.status === 'CONFIRMED' ? (
                                <span className="text-emerald-700">Confirmed</span>
                              ) : (
                                <span className="text-red-700">{appt.status}</span>
                              )}
                            </td>
                            <td className="py-2.5 px-2 text-right space-x-1 whitespace-nowrap">
                              {appt.status !== 'CONFIRMED' && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(appt.id, 'CONFIRMED')}
                                  className="px-2 py-1 rounded-lg border border-emerald-300 text-emerald-800 hover:bg-emerald-50 font-semibold"
                                >
                                  Confirm
                                </button>
                              )}
                              {appt.status !== 'CANCELLED' && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(appt.id, 'CANCELLED')}
                                  className="px-2 py-1 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 font-semibold"
                                >
                                  Cancel
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          ) : activeSection === 'APPROVALS' ? (
            <div className="space-y-6">
              {/* Pending Doctor Approvals Section */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 font-display flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-amber-600" />
                      <span>Pending Doctor Registrations ({pendingDoctors.length})</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Doctors who register via the Doctor Portal must be approved here before they can sign in or appear in patient clinic searches.
                    </p>
                  </div>
                </div>

                {pendingDoctors.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                    <div className="text-sm font-bold text-slate-800">
                      No Pending Doctor Registrations
                    </div>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      All registered doctors have been reviewed. Try registering a new doctor in the Doctor Portal to see their request appear here!
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {pendingDoctors.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-5 rounded-2xl bg-amber-50/60 border border-amber-200 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2.5 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[11px] font-extrabold">
                              PENDING APPROVAL
                            </span>
                            {doc.phone && (
                              <span className="text-xs font-mono text-slate-600 tabular-nums">
                                +91 {doc.phone}
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-slate-900 font-display">
                            {doc.name}
                          </h3>
                          <p className="text-xs font-semibold text-teal-800">
                            {doc.specialization} ({doc.specializationHi})
                          </p>
                          <p className="text-xs text-slate-600">
                            Clinic: <strong>{doc.clinicName}</strong> ({doc.clinicLocality},{' '}
                            {doc.clinicCity})
                          </p>
                          <p className="text-xs text-slate-600 tabular-nums">
                            Consultation Fee: <strong>₹{doc.consultationFee}</strong> · Experience:{' '}
                            <strong>{doc.experienceYears} yrs</strong>
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5 pt-2 border-t border-amber-200/70">
                          <button
                            type="button"
                            onClick={() => handleDoctorApproval(doc, 'APPROVED')}
                            className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors min-h-[40px]"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Approve Doctor Login</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDoctorApproval(doc, 'REJECTED')}
                            className="py-2.5 px-4 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors min-h-[40px]"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* All Doctors Verification Directory */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                <h3 className="text-base font-bold text-slate-900 font-display">
                  All Registered Doctors &amp; Verification Status ({adminDoctors.length})
                </h3>
                <div className="divide-y divide-slate-100 text-xs">
                  {adminDoctors.map((doc) => {
                    const status = doc.approvalStatus || 'APPROVED';
                    return (
                      <div
                        key={doc.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-sm">{doc.name}</span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                status === 'APPROVED'
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : status === 'REJECTED'
                                  ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                  : 'bg-amber-100 text-amber-900 border border-amber-300'
                              }`}
                            >
                              {status}
                            </span>
                          </div>
                          <div className="text-slate-500 mt-0.5">
                            {doc.specialization} · {doc.clinicName} ({doc.clinicCity}) · Fee: ₹
                            {doc.consultationFee}
                            {doc.phone ? ` · Mobile: ${doc.phone}` : ''}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-start sm:self-center">
                          {status !== 'APPROVED' && (
                            <button
                              type="button"
                              onClick={() => handleDoctorApproval(doc, 'APPROVED')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                          )}
                          {status === 'APPROVED' && (
                            <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Active &amp; Bookable</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : activeSection === 'APPOINTMENTS' ? (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 font-display">
                  All Patient Appointments ({filteredAppointments.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                      <th className="py-3.5 px-4">Booking ID</th>
                      <th className="py-3.5 px-4">Patient & Phone</th>
                      <th className="py-3.5 px-4">Doctor & Specialty</th>
                      <th className="py-3.5 px-4">Clinic</th>
                      <th className="py-3.5 px-4">Date & Slot</th>
                      <th className="py-3.5 px-4">Channel</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredAppointments.map((appt) => (
                      <tr key={appt.id} className="hover:bg-slate-50/80">
                        <td className="py-3.5 px-4 font-mono font-bold text-teal-800 tabular-nums">
                          {appt.bookingId}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{appt.patientName}</div>
                          <div className="font-mono text-slate-500 tabular-nums">+91 {appt.patientPhone}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{appt.doctorName}</div>
                          <div className="text-slate-500">{appt.specialization}</div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {appt.clinicName} ({appt.clinicLocality})
                        </td>
                        <td className="py-3.5 px-4 font-mono font-semibold text-slate-900 tabular-nums">
                          {appt.appointmentDate} · {appt.appointmentTime}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-600">
                          {appt.bookedVia} ({appt.languageUsed})
                        </td>
                        <td className="py-3.5 px-4 font-semibold">
                          {appt.status === 'CONFIRMED' && (
                            <span className="text-emerald-700">CONFIRMED</span>
                          )}
                          {appt.status === 'CANCELLED' && (
                            <span className="text-red-700">CANCELLED</span>
                          )}
                          {appt.status === 'COMPLETED' && (
                            <span className="text-slate-600">COMPLETED</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                          {appt.status !== 'CONFIRMED' && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(appt.id, 'CONFIRMED')}
                              className="px-2.5 py-1.5 rounded-lg border border-emerald-300 text-emerald-800 hover:bg-emerald-50 font-semibold inline-flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Confirm</span>
                            </button>
                          )}
                          {appt.status !== 'CANCELLED' && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(appt.id, 'CANCELLED')}
                              className="px-2.5 py-1.5 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 font-semibold inline-flex items-center gap-1"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Cancel</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeSection === 'CLINICS' ? (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              {/* Add Demo Clinic Form */}
              <form
                onSubmit={handleCreateClinic}
                className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 self-start"
              >
                <h2 className="text-base font-bold text-slate-900 font-display">
                  Add New Demo Clinic
                </h2>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Clinic Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Seva Polyclinic (DEMO)"
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl min-h-[40px]"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      value={clinicCity}
                      onChange={(e) => setClinicCity(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl min-h-[40px]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Locality
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Saket Nagar"
                      value={clinicLocality}
                      onChange={(e) => setClinicLocality(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl min-h-[40px]"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Street Address
                  </label>
                  <input
                    type="text"
                    placeholder="Plot / Street landmark"
                    value={clinicAddress}
                    onChange={(e) => setClinicAddress(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl min-h-[40px]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contact Number
                  </label>
                  <input
                    type="text"
                    value={clinicPhone}
                    onChange={(e) => setClinicPhone(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl font-mono tabular-nums min-h-[40px]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-teal-700 text-white text-xs font-semibold rounded-xl hover:bg-teal-800 inline-flex items-center justify-center gap-1.5 min-h-[44px]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Demo Clinic</span>
                </button>
              </form>

              {/* Existing Clinics List */}
              <div className="xl:col-span-7 space-y-3">
                {adminClinics.map((cl) => (
                  <div
                    key={cl.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="text-xs text-amber-800 font-semibold">
                        DEMO · {cl.locality}, {cl.city} · {cl.contactNumber}
                      </div>
                      <div className="text-base font-bold text-slate-900 font-display">
                        {cl.name}
                      </div>
                      <div className="text-xs text-slate-600">{cl.address}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteClinic(cl.id)}
                      className="px-3 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold inline-flex items-center gap-1.5 min-h-[40px] shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              {/* Add Doctor Form */}
              <form
                onSubmit={handleCreateDoctor}
                className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 self-start"
              >
                <h2 className="text-base font-bold text-slate-900 font-display">
                  Add Doctor to Clinic (Auto-Approved)
                </h2>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Doctor Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Dr. Sanjay Tiwari"
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl min-h-[40px]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Assign to Clinic
                  </label>
                  <select
                    value={docClinicId}
                    onChange={(e) => setDocClinicId(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl min-h-[40px] bg-white"
                  >
                    {adminClinics.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.locality})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Specialization (English)
                  </label>
                  <input
                    type="text"
                    value={docSpec}
                    onChange={(e) => setDocSpec(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl min-h-[40px]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Specialization (Hindi)
                  </label>
                  <input
                    type="text"
                    value={docSpecHi}
                    onChange={(e) => setDocSpecHi(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl min-h-[40px]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Consultation Fee (₹)
                  </label>
                  <input
                    type="number"
                    value={docFee}
                    onChange={(e) => setDocFee(Number(e.target.value))}
                    className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl font-mono tabular-nums min-h-[40px]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-teal-700 text-white text-xs font-semibold rounded-xl hover:bg-teal-800 inline-flex items-center justify-center gap-1.5 min-h-[44px]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Doctor</span>
                </button>
              </form>

              {/* Manage Doctor Time Slots */}
              <div className="xl:col-span-7 space-y-4">
                {adminDoctors.map((doc) => {
                  const status = doc.approvalStatus || 'APPROVED';
                  return (
                    <div
                      key={doc.id}
                      className={`bg-white border rounded-2xl p-5 space-y-4 ${
                        status === 'PENDING' ? 'border-amber-300 bg-amber-50/20' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-base font-bold text-slate-900 font-display">
                              {doc.name} · {doc.specialization}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                status === 'APPROVED'
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : status === 'REJECTED'
                                  ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                  : 'bg-amber-100 text-amber-900 border border-amber-300'
                              }`}
                            >
                              {status}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {doc.clinicName} ({doc.clinicLocality}, {doc.clinicCity}) · Fee: ₹
                            {doc.consultationFee}
                            {doc.phone ? ` · Mobile: ${doc.phone}` : ''}
                          </div>
                        </div>

                        {status !== 'APPROVED' && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDoctorApproval(doc, 'APPROVED')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            {status !== 'REJECTED' && (
                              <button
                                type="button"
                                onClick={() => handleDoctorApproval(doc, 'REJECTED')}
                                className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold inline-flex items-center gap-1"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-slate-600">
                          Configured Appointment Slots (Click × to remove a slot):
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {doc.slots.map((slot) => (
                            <div
                              key={slot.time}
                              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-mono text-slate-800 tabular-nums"
                            >
                              <Clock className="w-3 h-3 text-teal-700" />
                              <span>{slot.time}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveDoctorSlot(doc, slot.time)}
                                className="text-slate-400 hover:text-red-600 font-bold ml-1"
                                title="Remove slot"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        <input
                          type="text"
                          placeholder="e.g. 08:00 PM or 09:00 AM"
                          value={newSlotByDoc[doc.id] || ''}
                          onChange={(e) =>
                            setNewSlotByDoc((prev) => ({ ...prev, [doc.id]: e.target.value }))
                          }
                          className="px-3 py-2 text-xs border border-slate-300 rounded-xl font-mono tabular-nums min-h-[38px] w-48"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddDoctorSlot(doc)}
                          className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 min-h-[38px]"
                        >
                          + Add Slot
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
