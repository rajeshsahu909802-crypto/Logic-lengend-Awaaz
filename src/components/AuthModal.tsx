import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  UserPlus,
  LogIn,
  Phone,
  Lock,
  User,
  Globe,
  CheckCircle2,
  Stethoscope,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext.tsx';
import { awaazApi } from '../services/api.ts';
import { SupportedLanguage } from '../voice/speechProviders.ts';

export function AuthModal() {
  const {
    isAuthModalOpen,
    closeAuthModal,
    authModalInitialTab,
    loginUser,
    language,
    setLanguage,
    refreshAppointments,
  } = useAwaaz();

  const [tab, setTab] = useState<'LOGIN' | 'REGISTER'>(authModalInitialTab);
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('9826012345');
  const [password, setPassword] = useState<string>('patient123');
  const [preferredLang, setPreferredLang] = useState<SupportedLanguage>(language);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setTab(authModalInitialTab);
    setError(null);
    setSuccessMsg(null);
    if (authModalInitialTab === 'REGISTER') {
      setName('');
      setPhone('');
      setPassword('');
    } else {
      setPhone('9826012345');
      setPassword('patient123');
    }
  }, [authModalInitialTab, isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      if (tab === 'LOGIN') {
        const res = await awaazApi.login({ phone: phone.trim(), password });
        loginUser(res.token, res.user);
        await refreshAppointments(res.user.phone);
        setSuccessMsg(`Welcome back, ${res.user.name}!`);
        setTimeout(() => {
          closeAuthModal();
        }, 650);
      } else {
        const res = await awaazApi.register({
          name: name.trim(),
          phone: phone.trim(),
          password,
          preferredLanguage: preferredLang,
        });
        setLanguage(preferredLang);
        loginUser(res.token, res.user);
        await refreshAppointments(res.user.phone);
        setSuccessMsg(`Account created for ${res.user.name}!`);
        setTimeout(() => {
          closeAuthModal();
        }, 700);
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Authentication failed. Please verify your mobile number and password.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleOneClickDemoPatient = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await awaazApi.login({ phone: '9826012345', password: 'patient123' });
      loginUser(res.token, res.user);
      await refreshAppointments(res.user.phone);
      closeAuthModal();
    } catch {
      setError('Could not sign in with demo patient account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 overflow-y-auto"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white border border-teal-100 shadow-2xl overflow-hidden">
        {/* Top Super App Gradient Banner */}
        <div className="bg-gradient-to-r from-teal-700 via-teal-600 to-sky-600 px-6 py-5 text-white relative">
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close authentication modal"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold tracking-wider uppercase mb-2">
            <Sparkles className="w-3 h-3 text-teal-200" />
            <span>Awaaz Health & Wellness Super App</span>
          </div>
          <h2 id="auth-modal-title" className="text-xl font-extrabold font-display">
            {tab === 'LOGIN' ? 'User Sign In' : 'Create User Account'}
          </h2>
          <p className="text-xs text-teal-100 mt-0.5">
            {tab === 'LOGIN'
              ? 'Access your personalized Health Guide Plan, vitals tracker & voice bookings'
              : 'Register for instant voice appointments & bilingual health guide plans'}
          </p>
        </div>

        <div className="p-6 space-y-5">
          {/* Segmented Login / Register Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                setTab('LOGIN');
                setError(null);
                setPhone('9826012345');
                setPassword('patient123');
              }}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all min-h-[42px] ${
                tab === 'LOGIN'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>User Login</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('REGISTER');
                setError(null);
                setName('');
                setPhone('');
                setPassword('');
              }}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all min-h-[42px] ${
                tab === 'REGISTER'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>User Register</span>
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {tab === 'REGISTER' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Name (पूरा नाम)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Sunita Verma"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-teal-600 min-h-[44px]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                10-Digit Mobile Number (मोबाइल नंबर)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g., 9826012345"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-xl font-mono tabular-nums focus:outline-none focus:border-teal-600 min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password (पासवर्ड)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={tab === 'LOGIN' ? 'Demo: patient123' : 'Create password (min 6 chars)'}
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-teal-600 min-h-[44px]"
                />
              </div>
            </div>

            {tab === 'REGISTER' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Preferred Voice & Health Guide Language
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPreferredLang('hi-IN')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 min-h-[40px] ${
                      preferredLang === 'hi-IN'
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>हिंदी (hi-IN)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredLang('en-IN')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 min-h-[40px] ${
                      preferredLang === 'en-IN'
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>English (en-IN)</span>
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white text-sm font-bold shadow-sm transition-all flex items-center justify-center gap-2 min-h-[46px]"
            >
              {tab === 'LOGIN' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              <span>
                {loading
                  ? 'Please wait...'
                  : tab === 'LOGIN'
                  ? 'Sign In to Awaaz'
                  : 'Register & Start Health Plan'}
              </span>
            </button>
          </form>

          {/* 1-Click Demo Patient Login */}
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <button
              type="button"
              onClick={handleOneClickDemoPatient}
              disabled={loading}
              className="w-full py-2.5 px-3.5 rounded-xl bg-sky-50 hover:bg-sky-100/80 border border-sky-200 text-sky-900 text-xs font-bold transition-colors flex items-center justify-between min-h-[42px]"
            >
              <span>1-Click Demo Patient Login (Rameshchandra Verma)</span>
              <span className="font-mono text-[11px] text-sky-700 tabular-nums">9826012345</span>
            </button>

            <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
              <Link
                to="/doctor"
                onClick={closeAuthModal}
                className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
              >
                <Stethoscope className="w-3.5 h-3.5" />
                <span>Doctor Login / Register →</span>
              </Link>
              <Link
                to="/admin"
                onClick={closeAuthModal}
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:underline"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin Console →</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
