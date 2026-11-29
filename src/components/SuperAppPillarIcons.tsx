import React from 'react';

export function HeartVitalsPillarIcon({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-2xl bg-gradient-to-br from-rose-400 via-pink-500 to-rose-600 shadow-[0_10px_24px_-4px_rgba(244,63,94,0.45),inset_0_2px_4px_rgba(255,255,255,0.45)] flex items-center justify-center shrink-0 relative overflow-hidden`}
    >
      <div className="absolute -top-4 -left-4 w-10 h-10 rounded-full bg-white/25 blur-xs pointer-events-none" />
      <svg viewBox="0 0 48 48" className="w-3/5 h-3/5 drop-shadow-xs" fill="none">
        <path
          d="M24 41s-15-9.4-15-20.5C9 14.4 13.6 10 19 10c3.1 0 5.9 1.6 7.5 4 1.6-2.4 4.4-4 7.5-4 5.4 0 10 4.4 10 10.5C39 31.6 24 41 24 41z"
          fill="#FFFFFF"
        />
        <path
          d="M14 23h5l2.5-5 4 11 3-6H34"
          stroke="#E11D48"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function StethoscopeConsultPillarIcon({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-sky-700 shadow-[0_10px_24px_-4px_rgba(13,148,136,0.45),inset_0_2px_4px_rgba(255,255,255,0.45)] flex items-center justify-center shrink-0 relative overflow-hidden`}
    >
      <div className="absolute -top-4 -left-4 w-10 h-10 rounded-full bg-white/25 blur-xs pointer-events-none" />
      <svg viewBox="0 0 48 48" className="w-3/5 h-3/5 drop-shadow-xs" fill="none">
        <path
          d="M15 10v9a8 8 0 0016 0v-9"
          stroke="#FFFFFF"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path
          d="M23 27v5a7 7 0 0014 0v-4"
          stroke="#FFFFFF"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <circle cx="37" cy="24" r="3.8" fill="#E0F2FE" stroke="#FFFFFF" strokeWidth="2" />
        <circle cx="15" cy="10" r="2.2" fill="#FFFFFF" />
        <circle cx="31" cy="10" r="2.2" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

export function AppleNutritionPillarIcon({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-2xl bg-gradient-to-br from-lime-400 via-emerald-500 to-teal-700 shadow-[0_10px_24px_-4px_rgba(16,185,129,0.45),inset_0_2px_4px_rgba(255,255,255,0.45)] flex items-center justify-center shrink-0 relative overflow-hidden`}
    >
      <div className="absolute -top-4 -left-4 w-10 h-10 rounded-full bg-white/25 blur-xs pointer-events-none" />
      <svg viewBox="0 0 48 48" className="w-3/5 h-3/5 drop-shadow-xs" fill="none">
        <path
          d="M24 14c2-4 6-5 8-5 0 3-2 6-5 6-1 0-2-.5-3-1z"
          fill="#DCFCE7"
        />
        <path
          d="M24 17c-4.5 0-11 2.8-11 11.2C13 35.5 18 40 21.5 40c1.4 0 2-.8 2.5-.8s1.1.8 2.5.8C30 40 35 35.5 35 28.2 35 19.8 28.5 17 24 17z"
          fill="#FFFFFF"
        />
        <path
          d="M24 17c4.5 0 11 2.8 11 11.2C35 35.5 30 40 26.5 40c-1.4 0-2-.8-2.5-.8V17z"
          fill="#A7F3D0"
          fillOpacity="0.6"
        />
      </svg>
    </div>
  );
}

export function LotusWellnessPillarIcon({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-2xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-700 shadow-[0_10px_24px_-4px_rgba(37,99,235,0.45),inset_0_2px_4px_rgba(255,255,255,0.45)] flex items-center justify-center shrink-0 relative overflow-hidden`}
    >
      <div className="absolute -top-4 -left-4 w-10 h-10 rounded-full bg-white/25 blur-xs pointer-events-none" />
      <svg viewBox="0 0 48 48" className="w-3/5 h-3/5 drop-shadow-xs" fill="none">
        {/* Center petal */}
        <path
          d="M24 11c4.5 5.5 6 11.5 6 17 0 3.3-2.7 6-6 6s-6-2.7-6-6c0-5.5 1.5-11.5 6-17z"
          fill="#FFFFFF"
        />
        {/* Left inner petal */}
        <path
          d="M19 17c-5.5 2-9 7-9 12 0 3 3.5 5 8.5 5-1.5-4.5-1.5-10.5.5-17z"
          fill="#E0F2FE"
        />
        {/* Right inner petal */}
        <path
          d="M29 17c5.5 2 9 7 9 12 0 3-3.5 5-8.5 5 1.5-4.5 1.5-10.5-.5-17z"
          fill="#E0F2FE"
        />
        {/* Base */}
        <path
          d="M10 34c4 3 9 4 14 4s10-1 14-4c-4.5 1-9.5 1.5-14 1.5S14.5 35 10 34z"
          fill="#BAE6FD"
        />
      </svg>
    </div>
  );
}

/**
 * Radial Heart-Pulse Wellness Gauge Ring matching the central phone screen in image_5043f269.png
 */
export function RadialWellnessGauge({
  score = 92,
  size = 180,
}: {
  score?: number;
  size?: number;
}) {
  const radiusOuter = 74;
  const circumferenceOuter = 2 * Math.PI * radiusOuter;
  const offsetOuter = circumferenceOuter - (Math.min(100, Math.max(0, score)) / 100) * circumferenceOuter;

  const radiusInner = 58;
  const circumferenceInner = 2 * Math.PI * radiusInner;
  const offsetInner =
    circumferenceInner - (Math.min(100, Math.max(0, score - 5)) / 100) * circumferenceInner;

  return (
    <div
      style={{ width: size, height: size }}
      className="relative flex items-center justify-center select-none mx-auto"
    >
      {/* Ambient glow */}
      <div className="absolute inset-3 rounded-full bg-gradient-to-tr from-emerald-400/30 via-cyan-400/25 to-amber-300/30 blur-xl pointer-events-none" />

      <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
        <defs>
          <linearGradient id="wellnessOuterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FACC15" />
            <stop offset="50%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
          <linearGradient id="wellnessInnerGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#2DD4BF" />
          </linearGradient>
        </defs>

        {/* Outer dashed track */}
        <circle
          cx="90"
          cy="90"
          r={radiusOuter}
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="10"
          strokeDasharray="18 6"
          fill="none"
        />
        {/* Outer active progress arc */}
        <circle
          cx="90"
          cy="90"
          r={radiusOuter}
          stroke="url(#wellnessOuterGrad)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumferenceOuter}
          strokeDashoffset={offsetOuter}
          fill="none"
          className="transition-all duration-700"
        />

        {/* Inner track */}
        <circle
          cx="90"
          cy="90"
          r={radiusInner}
          stroke="rgba(255,255,255,0.15)"
          strokeWidth="6"
          fill="rgba(14, 116, 144, 0.35)"
        />
        {/* Inner active arc */}
        <circle
          cx="90"
          cy="90"
          r={radiusInner}
          stroke="url(#wellnessInnerGrad)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumferenceInner}
          strokeDashoffset={offsetInner}
          fill="none"
          className="transition-all duration-700"
        />
      </svg>

      {/* Center Coral Heart with ECG Pulse */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-full bg-gradient-to-b from-sky-500/40 to-teal-900/60 border border-white/30 backdrop-blur-xs flex flex-col items-center justify-center shadow-inner">
          <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow" fill="none">
            <path
              d="M24 39s-13.5-8.5-13.5-18.5C10.5 15 14.6 11 19.5 11c2.8 0 5.3 1.4 6.8 3.6 1.5-2.2 4-3.6 6.8-3.6 4.9 0 9 4 9 9.5C37.5 30.5 24 39 24 39z"
              fill="#FB7185"
            />
            <path
              d="M14 23h5l2.2-4.5 3.6 9.5 2.7-5H33"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <span className="mt-1 text-xs font-mono font-extrabold text-teal-100 tabular-nums tracking-tight">
          {score}% VITAL
        </span>
      </div>
    </div>
  );
}
