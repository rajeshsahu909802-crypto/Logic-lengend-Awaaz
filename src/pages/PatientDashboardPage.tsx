import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  User,
  Phone,
  Trash2,
  XCircle,
  CheckCircle2,
  Mic,
  Shield,
  LogIn,
  LogOut,
} from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext.tsx';
import { awaazApi } from '../services/api.ts';

export function PatientDashboardPage() {
  const {
    user,
    loginUser,
    logoutUser,
    language,
    setLanguage,
    appointments,
    refreshAppointments,
    voiceHistory,
    saveHistoryEnabled,
    setSaveHistoryEnabled,
    clearVoiceHistory,
  } = useAwaaz();

  const [lookupPhone, setLookupPhone] = useState<string>(user?.phone || '9826012345');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [authName, setAuthName] = useState<string>('');
  const [authPhone, setAuthPhone] = useState<string>('9826012345');
  const [authPassword, setAuthPassword] = useState<string>('patient123');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(false);

  const upcomingAppointments = appointments.filter((a) => a.status === 'CONFIRMED');
  const pastOrCancelledAppointments = appointments.filter((a) => a.status !== 'CONFIRMED');

  const handlePhoneLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    await refreshAppointments(lookupPhone);
  };

  const handleCancelBooking = async (bookingId: string) => {
    setCancellingId(bookingId);
    try {
      await awaazApi.cancelAppointment(bookingId);
      await refreshAppointments(lookupPhone);
    } catch (err) {
      console.error('Cancel failed:', err);
    } finally {
      setCancellingId(null);
    }
  };

  const handlePatientAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (authMode === 'LOGIN') {
        const res = await awaazApi.login({ phone: authPhone, password: authPassword });
        loginUser(res.token, res.user);
        setLookupPhone(res.user.phone);
        await refreshAppointments(res.user.phone);
      } else {
        const res = await awaazApi.register({
          name: authName,
          phone: authPhone,
          password: authPassword,
          preferredLanguage: language,
        });
        loginUser(res.token, res.user);
        setLookupPhone(res.user.phone);
        await refreshAppointments(res.user.phone);
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Authentication failed. Please check your credentials.';
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold text-teal-700 mb-1">
            PATIENT PORTAL · DEMO MODE
          </p>
          <h1 className="text-3xl font-bold text-slate-900 font-display">
            My Appointments & Voice Preferences
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            View upcoming demo clinic bookings, cancel appointments, or manage your preferred language and voice history.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-700 text-white text-sm font-semibold rounded-xl hover:bg-teal-800 transition-colors min-h-[44px] self-start md:self-auto"
        >
          <Mic className="w-4 h-4" />
          <span>Book New via Voice</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* LEFT (8 cols): Upcoming & Past Appointments */}
        <div className="lg:col-span-8 space-y-8">
          {/* Quick Mobile Number Filter */}
          <form
            onSubmit={handlePhoneLookup}
            className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Filter Bookings by Mobile Number
              </h2>
              <p className="text-xs text-slate-500">
                Demo patient mobile: 9826012345 (or enter the number you spoke during voice booking)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="tel"
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
                placeholder="10-digit mobile"
                className="px-3.5 py-2 text-sm border border-slate-300 rounded-xl font-mono tabular-nums focus:outline-none focus:border-teal-700 min-h-[42px] w-40"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 min-h-[42px] whitespace-nowrap"
              >
                Lookup
              </button>
              <button
                type="button"
                onClick={() => {
                  setLookupPhone('');
                  refreshAppointments('');
                }}
                className="px-3 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 min-h-[42px] whitespace-nowrap"
              >
                Show All
              </button>
            </div>
          </form>

          {/* Upcoming Confirmed Appointments */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900 font-display">
              Upcoming Appointments ({upcomingAppointments.length})
            </h2>

            {upcomingAppointments.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  No active upcoming appointments found for this filter.
                </p>
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-700 text-white text-xs font-semibold rounded-xl hover:bg-teal-800 min-h-[42px]"
                >
                  <Mic className="w-4 h-4" />
                  <span>Book Appointment by Speaking</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                        <span className="font-bold text-teal-800">{appt.bookingId}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          CONFIRMED
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Booked via {appt.bookedVia}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-800 font-semibold">DEMO</span>
                      </div>

                      <h3 className="text-lg font-bold text-slate-900 font-display">
                        {appt.doctorName} · {appt.specialization}
                      </h3>

                      <div className="text-xs text-slate-600">
                        {appt.clinicName} · {appt.clinicLocality}, {appt.clinicCity}
                      </div>

                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-mono text-slate-800 tabular-nums">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-teal-700" />
                          {appt.appointmentDate}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <Clock className="w-3.5 h-3.5 text-teal-700" />
                          {appt.appointmentTime}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          {appt.patientName} (+91 {appt.patientPhone})
                        </span>
                        <span>Fee: ₹{appt.consultationFee}</span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      <button
                        type="button"
                        disabled={cancellingId === appt.bookingId}
                        onClick={() => handleCancelBooking(appt.bookingId)}
                        className="px-4 py-2.5 rounded-xl border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50 transition-colors inline-flex items-center gap-1.5 min-h-[44px] whitespace-nowrap"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>
                          {cancellingId === appt.bookingId
                            ? 'Cancelling...'
                            : 'Cancel Appointment'}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Past & Cancelled Appointments */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900 font-display">
              Past & Cancelled Appointments ({pastOrCancelledAppointments.length})
            </h2>

            {pastOrCancelledAppointments.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 text-xs text-slate-500">
                No past or cancelled appointments recorded.
              </div>
            ) : (
              <div className="space-y-3">
                {pastOrCancelledAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between gap-4 opacity-75"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-mono text-slate-500 tabular-nums">
                        {appt.bookingId} · Status: <strong className="text-red-700">{appt.status}</strong> · DEMO
                      </div>
                      <div className="text-sm font-bold text-slate-900">
                        {appt.doctorName} ({appt.specialization}) — {appt.clinicName}
                      </div>
                      <div className="text-xs font-mono text-slate-600 tabular-nums">
                        {appt.appointmentDate} at {appt.appointmentTime} · Patient: {appt.patientName}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT (4 cols): Patient Profile, Language Preference & Privacy-Controlled Voice History */}
        <div className="lg:col-span-4 space-y-6">
          {/* Patient Account Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 font-display">
                Patient Profile
              </h2>
              {user && (
                <button
                  type="button"
                  onClick={logoutUser}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>

            {user ? (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-xs text-slate-500">Name</span>
                  <span className="font-semibold text-slate-900">{user.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-slate-500">Mobile</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    +91 {user.phone}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-slate-500">Account Role</span>
                  <span className="font-semibold text-teal-800 capitalize">{user.role}</span>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePatientAuth} className="space-y-3">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setAuthMode('LOGIN')}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg ${
                      authMode === 'LOGIN' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Demo Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('REGISTER')}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg ${
                      authMode === 'REGISTER' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    New Patient
                  </button>
                </div>

                {authError && (
                  <p className="text-xs text-red-700 bg-red-50 p-2.5 rounded-lg">{authError}</p>
                )}

                {authMode === 'REGISTER' && (
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl min-h-[40px]"
                    required
                  />
                )}

                <input
                  type="tel"
                  placeholder="10-Digit Mobile (Demo: 9826012345)"
                  value={authPhone}
                  onChange={(e) => setAuthPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl font-mono tabular-nums min-h-[40px]"
                  required
                />

                <input
                  type="password"
                  placeholder="Password (Demo: patient123)"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl min-h-[40px]"
                  required
                />

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 min-h-[42px]"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>
                    {authLoading
                      ? 'Authenticating...'
                      : authMode === 'LOGIN'
                      ? 'Sign In (Demo Patient)'
                      : 'Create Patient Account'}
                  </span>
                </button>
              </form>
            )}

            {/* Preferred Voice Language */}
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Preferred Voice & Assistant Language
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLanguage('hi-IN')}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition-colors min-h-[40px] ${
                    language === 'hi-IN'
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  हिंदी (hi-IN)
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en-IN')}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition-colors min-h-[40px] ${
                    language === 'en-IN'
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  English (en-IN)
                </button>
              </div>
            </div>
          </div>

          {/* Privacy-Controlled Voice Interaction History */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-teal-700" />
                <h2 className="text-base font-bold text-slate-900 font-display">
                  Voice History & Privacy
                </h2>
              </div>
              <button
                type="button"
                onClick={clearVoiceHistory}
                className="text-xs font-semibold text-red-700 hover:underline inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Awaaz never stores raw audio recordings. Only minimal text transcripts from your active session are shown below.
            </p>

            <label className="flex items-center justify-between text-xs font-semibold text-slate-700 py-1 cursor-pointer">
              <span>Show Voice Session Transcript</span>
              <input
                type="checkbox"
                checked={saveHistoryEnabled}
                onChange={(e) => setSaveHistoryEnabled(e.target.checked)}
                className="w-4 h-4 accent-teal-700 rounded"
              />
            </label>

            {saveHistoryEnabled ? (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {voiceHistory.map((turn) => (
                  <div
                    key={turn.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs space-y-1"
                  >
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span className="font-bold">
                        {turn.role === 'user' ? 'Patient' : 'Awaaz'}
                      </span>
                      <span className="font-mono tabular-nums">{turn.timestamp}</span>
                    </div>
                    <p className="text-slate-800">{turn.text}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 text-xs text-slate-500 text-center">
                Transcript display is paused for privacy.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
