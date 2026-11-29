import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Mic, UserPlus, LogIn, User, LogOut } from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext.tsx';

export function Navbar() {
  const location = useLocation();
  const { user, openAuthModal, logoutUser } = useAwaaz();

  const navItems = [
    { path: '/', label: 'Voice Assistant' },
    { path: '/wellness', label: 'Health & Wellness' },
    { path: '/clinics', label: 'Find Clinics' },
    { path: '/dashboard', label: 'My Appointments' },
    { path: '/doctor', label: 'Doctor Portal' },
    { path: '/admin', label: 'Admin Console' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-xl border-b border-teal-100/90 px-4 sm:px-6 py-3 shadow-2xs">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Zone 1: Single text element wordmark */}
        <Link
          to="/"
          className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-slate-900 via-teal-800 to-sky-700 bg-clip-text text-transparent font-display whitespace-nowrap shrink-0"
        >
          Awaaz
        </Link>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`transition-all whitespace-nowrap shrink-0 py-1.5 border-b-2 ${
                  isActive
                    ? 'text-teal-700 border-teal-600 font-bold'
                    : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: User Register/Login + Speak to Book */}
        <div className="flex items-center gap-2 shrink-0">
          {user ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 border border-teal-200 text-xs font-bold text-teal-900 min-h-[40px]">
              <User className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <span className="max-w-[110px] truncate">{user.name.split(' ')[0]}</span>
              <button
                type="button"
                onClick={logoutUser}
                title="Sign Out"
                className="ml-1 p-1 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openAuthModal('LOGIN')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-teal-900 bg-teal-50 hover:bg-teal-100/80 border border-teal-200 rounded-xl transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <LogIn className="w-3.5 h-3.5 text-teal-700" />
                <span>Login</span>
              </button>
              <button
                type="button"
                onClick={() => openAuthModal('REGISTER')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-sky-900 bg-sky-50 hover:bg-sky-100/80 border border-sky-200 rounded-xl transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <UserPlus className="w-3.5 h-3.5 text-sky-700" />
                <span>Register</span>
              </button>
            </div>
          )}

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-teal-600 to-emerald-600 rounded-xl hover:from-teal-700 hover:to-emerald-700 shadow-sm hover:shadow transition-all whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Mic className="w-4 h-4" />
            <span>Speak to Book</span>
          </Link>
        </div>
      </div>

      {/* Mobile & Tablet accessible single-line nav links */}
      <nav className="flex lg:hidden items-center justify-between gap-1.5 pt-2.5 mt-2.5 border-t border-slate-100 overflow-x-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap shrink-0 min-h-[36px] flex items-center transition-colors ${
                isActive
                  ? 'bg-teal-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
