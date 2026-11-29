import React from 'react';

interface DoctorAvatarProps {
  name: string;
  specialization?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  inverted?: boolean;
}

const PALETTES = [
  'from-teal-500 via-emerald-500 to-cyan-600',
  'from-sky-500 via-blue-600 to-indigo-600',
  'from-emerald-500 via-teal-600 to-sky-700',
  'from-indigo-500 via-blue-600 to-sky-600',
  'from-cyan-500 via-teal-600 to-emerald-700',
];

export function DoctorAvatar({
  name,
  specialization = '',
  size = 'md',
  inverted = false,
}: DoctorAvatarProps) {
  const cleanName = name.replace(/^Dr\.?\s*/i, '').trim();
  const initials = cleanName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const hash = cleanName.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const gradientClass = PALETTES[hash % PALETTES.length];

  const sizeClasses = {
    sm: 'w-10 h-10 rounded-xl text-xs',
    md: 'w-14 h-14 rounded-2xl text-base',
    lg: 'w-16 h-16 rounded-2xl text-lg',
    xl: 'w-20 h-20 rounded-3xl text-xl',
  }[size];

  return (
    <div
      className={`relative shrink-0 overflow-hidden flex items-center justify-center font-bold font-display select-none shadow-sm ${sizeClasses} ${
        inverted
          ? 'bg-white/20 text-white border border-white/35 backdrop-blur-xs'
          : `bg-gradient-to-br ${gradientClass} text-white ring-2 ring-white shadow-md`
      }`}
      title={`${name} ${specialization ? `(${specialization})` : ''}`}
    >
      {/* Subtle Medical Coat & Stethoscope Silhouette SVG */}
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        fill="none"
        className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
      >
        <circle cx="32" cy="21" r="10" fill="currentColor" />
        <path
          d="M12 58C12 45.8497 20.9543 37 32 37C43.0457 37 52 45.8497 52 58"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M23 39C23 45 27 49 32 49C37 49 41 45 41 39"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>

      {/* Crisp Initials Foreground */}
      <span className="relative z-10 tracking-tight drop-shadow-xs">{initials || 'DR'}</span>

      {/* Online / Verified Green Dot */}
      <span
        aria-hidden="true"
        className="absolute bottom-1 right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-900/20"
      />
    </div>
  );
}
