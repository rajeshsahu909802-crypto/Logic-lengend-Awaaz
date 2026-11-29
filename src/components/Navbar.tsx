import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Mic } from 'lucide-react';

export function Navbar() {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Voice Assistant' },
    { path: '/clinics', label: 'Find Clinics' },
    { path: '/dashboard', label: 'My Appointments' },
    { path: '/doctor', label: 'Doctor Portal' },
    { path: '/admin', label: 'Admin Console' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <Link
          to="/"
          className="text-xl font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
        >
          Awaaz
        </Link>

        {/* Zone 2: 4 clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  isActive
                    ? 'text-teal-700 border-teal-700 font-semibold'
                    : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 rounded-xl hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <Mic className="w-4 h-4" />
            <span>Speak to Book</span>
          </Link>
        </div>
      </div>

      {/* Mobile accessible single-line nav links */}
      <nav className="flex md:hidden items-center justify-between gap-2 pt-3 mt-3 border-t border-slate-100 overflow-x-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 min-h-[40px] flex items-center ${
                isActive
                  ? 'bg-teal-50 text-teal-800'
                  : 'text-slate-600 hover:text-slate-900'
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
