import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  MapPin,
  Phone,
  Stethoscope,
  Clock,
  Calendar,
  Heart,
  ChevronLeft,
  ChevronRight,
  Activity,
  ArrowUpRight,
} from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext.tsx';
import { ClinicInfo, DoctorInfo, DoctorSlot, awaazApi } from '../services/api.ts';
import { BookingModal } from '../components/BookingModal.tsx';

const SPECIALIZATIONS = [
  'ALL',
  'General Physician',
  'Pediatrician',
  'Cardiologist',
  'Gynecologist',
  'Orthopedic',
];

const CITIES = [
  'ALL',
  'Indore',
  'Jabalpur',
  'Bhopal',
  'Gwalior',
  'Ujjain',
  'Rewa',
  'Sagar',
  'Ratlam',
  'Dewas',
  'Satna',
  'Chhindwara',
];

function buildWeekDays() {
  const days = [];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const base = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    days.push({
      iso: d.toISOString().split('T')[0],
      dayLabel: dayNames[d.getDay()],
      dateNum: d.getDate(),
      monthYear: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    });
  }
  return days;
}

export function ClinicsDiscoveryPage() {
  const { clinics, loadingClinics, user } = useAwaaz();

  const weekDays = useMemo(() => buildWeekDays(), []);
  const [selectedDayIso, setSelectedDayIso] = useState<string>(
    weekDays[1]?.iso || weekDays[0].iso
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSpecialization, setSelectedSpecialization] = useState<string>('ALL');
  const [selectedCity, setSelectedCity] = useState<string>('ALL');
  const [favoriteDocs, setFavoriteDocs] = useState<Record<string, boolean>>({});

  // Right-side Selected Doctor Schedule Panel state (matches Screenshot 2 right panel)
  const [activeClinic, setActiveClinic] = useState<ClinicInfo | null>(null);
  const [activeDoctor, setActiveDoctor] = useState<DoctorInfo | null>(null);
  const [liveSlots, setLiveSlots] = useState<DoctorSlot[]>([]);
  const [selectedSlotTime, setSelectedSlotTime] = useState<string>('');
  const [loadingLiveSlots, setLoadingLiveSlots] = useState<boolean>(false);

  const [bookingTarget, setBookingTarget] = useState<{
    clinic: ClinicInfo;
    doctor?: DoctorInfo;
    date?: string;
    slot?: string;
  } | null>(null);

  const filteredClinics = useMemo(() => {
    return clinics.filter((cl) => {
      if (selectedCity !== 'ALL' && cl.city.toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }
      if (selectedSpecialization !== 'ALL') {
        const hasSpec = cl.doctors.some(
          (d) => d.specialization.toLowerCase() === selectedSpecialization.toLowerCase()
        );
        if (!hasSpec) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const docMatch = cl.doctors.some(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            d.specialization.toLowerCase().includes(q) ||
            d.specializationHi.includes(q)
        );
        return (
          cl.name.toLowerCase().includes(q) ||
          cl.locality.toLowerCase().includes(q) ||
          cl.city.toLowerCase().includes(q) ||
          cl.address.toLowerCase().includes(q) ||
          docMatch
        );
      }
      return true;
    });
  }, [clinics, searchQuery, selectedCity, selectedSpecialization]);

  // Flatten doctors with their clinic reference for Top Doctors showcase
  const allFilteredDoctors = useMemo(() => {
    const list: Array<{ doctor: DoctorInfo; clinic: ClinicInfo }> = [];
    for (const cl of filteredClinics) {
      for (const doc of cl.doctors) {
        if (
          selectedSpecialization === 'ALL' ||
          doc.specialization.toLowerCase() === selectedSpecialization.toLowerCase()
        ) {
          list.push({ doctor: doc, clinic: cl });
        }
      }
    }
    return list;
  }, [filteredClinics, selectedSpecialization]);

  useEffect(() => {
    if (allFilteredDoctors.length > 0 && !activeDoctor) {
      setActiveDoctor(allFilteredDoctors[0].doctor);
      setActiveClinic(allFilteredDoctors[0].clinic);
    }
  }, [allFilteredDoctors, activeDoctor]);

  useEffect(() => {
    if (!activeDoctor) return;
    let mounted = true;
    setLoadingLiveSlots(true);
    awaazApi
      .fetchDoctorSlots(activeDoctor.id, selectedDayIso)
      .then((res) => {
        if (!mounted) return;
        setLiveSlots(res);
        const firstAvail = res.find((s) => s.isAvailable !== false);
        setSelectedSlotTime(firstAvail ? firstAvail.time : '');
      })
      .catch(() => {
        if (mounted) setLiveSlots(activeDoctor.slots);
      })
      .finally(() => {
        if (mounted) setLoadingLiveSlots(false);
      });
    return () => {
      mounted = false;
    };
  }, [activeDoctor, selectedDayIso]);

  const activeDayObj = weekDays.find((d) => d.iso === selectedDayIso) || weekDays[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Top Greeting Bar matching Screenshot 2 ("Hello, Ramesh", date, search, filter) */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal-600 to-emerald-600 text-white font-bold text-base flex items-center justify-center font-display shrink-0">
            {(user?.name || 'Ramesh Verma')
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)}
          </div>
          <div>
            <p className="text-xs font-semibold text-amber-800">
              DEMO CLINIC DISCOVERY · NOT VERIFIED REAL PROVIDERS
            </p>
            <h1 className="text-2xl font-bold text-slate-900 font-display">
              Hello, {user?.name || 'Ramesh Verma'}
            </h1>
            <p className="text-xs text-slate-500">
              {activeDayObj.dateNum} {activeDayObj.monthYear} · Select a specialist & available time slot
            </p>
          </div>
        </div>

        {/* Search & City Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 max-w-2xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search doctors, clinics, or locality (Vijay Nagar, Palasia)..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:bg-white focus:border-teal-600 min-h-[44px]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-2xl">
            {CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => setSelectedCity(city)}
                className={`px-3 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                  selectedCity === city
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {city === 'ALL' ? 'All Cities' : city}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Condition & Specialization Quick Filter Cards (Matching "Disease monitoring" / Category tiles in Screenshot 2) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {SPECIALIZATIONS.map((spec) => (
          <button
            key={spec}
            type="button"
            onClick={() => setSelectedSpecialization(spec)}
            className={`px-4 py-2.5 text-xs font-semibold rounded-2xl transition-colors whitespace-nowrap shrink-0 min-h-[40px] flex items-center gap-2 ${
              selectedSpecialization === spec
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-teal-500'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>{spec === 'ALL' ? 'All Top Doctors' : spec}</span>
          </button>
        ))}
      </div>

      {/* Main Split matching Screenshot 2:
          LEFT (7 cols): Top Doctors Featured Teal Cards with 7-Day Availability Strip & Condition Monitoring Cards
          RIGHT (5 cols): Active Doctor Detail Panel with ECG wave divider, Date Selector, Today Availability Slots Grid, and "Book Appointment" CTA */}
      {loadingClinics ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 h-96 bg-white border border-slate-200 rounded-3xl animate-pulse" />
          <div className="lg:col-span-5 h-96 bg-white border border-slate-200 rounded-3xl animate-pulse" />
        </div>
      ) : allFilteredDoctors.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-800">
            No demo doctors or clinics match your filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCity('ALL');
              setSelectedSpecialization('ALL');
            }}
            className="px-4 py-2.5 bg-teal-600 text-white text-xs font-semibold rounded-xl hover:bg-teal-700 min-h-[42px]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN (7 cols): Top Doctors Teal Cards + Common Symptoms Triage */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 font-display">
                Top Doctors ({allFilteredDoctors.length})
              </h2>
              <span className="text-xs text-teal-700 font-semibold">
                Click any doctor card to inspect live slots
              </span>
            </div>

            <div className="space-y-5">
              {allFilteredDoctors.map(({ doctor, clinic }) => {
                const isSelectedDoc = activeDoctor?.id === doctor.id;
                const isFav = Boolean(favoriteDocs[doctor.id]);
                return (
                  <div
                    key={doctor.id}
                    onClick={() => {
                      setActiveDoctor(doctor);
                      setActiveClinic(clinic);
                    }}
                    className={`cursor-pointer rounded-3xl p-6 transition-all ${
                      isSelectedDoc
                        ? 'bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-lg ring-4 ring-teal-500/20'
                        : 'bg-white border border-slate-200 text-slate-900 hover:border-teal-400'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-3 flex-1">
                        {/* Rating & Favorite row */}
                        <div className="flex items-center justify-between">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold font-mono tabular-nums ${
                              isSelectedDoc
                                ? 'bg-white text-slate-900'
                                : 'bg-amber-50 text-amber-900 border border-amber-200'
                            }`}
                          >
                            <span>★ 4.8</span>
                            <span>·</span>
                            <span>{doctor.experienceYears} yrs</span>
                          </span>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFavoriteDocs((prev) => ({
                                ...prev,
                                [doctor.id]: !prev[doctor.id],
                              }));
                            }}
                            aria-label="Bookmark doctor"
                            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                              isSelectedDoc
                                ? 'bg-white text-rose-600'
                                : 'bg-slate-100 text-slate-500 hover:text-rose-600'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${isFav ? 'fill-current text-rose-600' : ''}`} />
                          </button>
                        </div>

                        {/* Doctor Name, Specialty & Session Fee */}
                        <div className="flex items-center gap-4">
                          <div
                            className={`w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-xl font-display shrink-0 ${
                              isSelectedDoc
                                ? 'bg-white/20 text-white border border-white/30'
                                : 'bg-teal-50 text-teal-800 border border-teal-200'
                            }`}
                          >
                            {doctor.name
                              .replace('Dr.', '')
                              .trim()
                              .split(' ')
                              .map((n) => n[0])
                              .join('')
                              .slice(0, 2)}
                          </div>
                          <div>
                            <div
                              className={`text-xs font-medium ${
                                isSelectedDoc ? 'text-teal-100' : 'text-teal-700'
                              }`}
                            >
                              {doctor.specialization} · {doctor.specializationHi}
                            </div>
                            <h3 className="text-2xl font-bold font-display leading-tight">
                              {doctor.name}
                            </h3>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-base font-mono font-bold tabular-nums">
                                ₹{doctor.consultationFee}/session
                              </span>
                              <span
                                className={`text-xs ${
                                  isSelectedDoc ? 'text-teal-100' : 'text-slate-500'
                                }`}
                              >
                                · {clinic.name} ({clinic.locality}, {clinic.city})
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Availability 7-Day Horizontal Pill Selector inside Featured Card matching Screenshot 2 */}
                    <div
                      className={`mt-5 rounded-2xl p-4 space-y-3 ${
                        isSelectedDoc
                          ? 'bg-teal-900/30 border border-white/20'
                          : 'bg-slate-50 border border-slate-200/80'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">
                          Availability · {doctor.slots.length} slots
                        </span>
                        <span className="font-mono tabular-nums opacity-85">
                          &lt; {activeDayObj.monthYear} &gt;
                        </span>
                      </div>

                      <div className="grid grid-cols-7 gap-1.5">
                        {weekDays.map((d) => {
                          const isDayActive = d.iso === selectedDayIso;
                          return (
                            <button
                              key={d.iso}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveDoctor(doctor);
                                setActiveClinic(clinic);
                                setSelectedDayIso(d.iso);
                              }}
                              className={`py-2 px-1 rounded-2xl flex flex-col items-center justify-center transition-colors min-h-[56px] ${
                                isDayActive
                                  ? isSelectedDoc
                                    ? 'bg-teal-950 text-white font-bold shadow-xs'
                                    : 'bg-teal-600 text-white font-bold shadow-xs'
                                  : isSelectedDoc
                                  ? 'bg-white/85 text-slate-900 hover:bg-white'
                                  : 'bg-white border border-slate-200 text-slate-700 hover:border-teal-500'
                              }`}
                            >
                              <span className="text-[10px] opacity-75">{d.dayLabel}</span>
                              <span className="text-xs font-mono font-bold tabular-nums mt-0.5">
                                {d.dateNum}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Disease & Symptom Monitoring Section matching Screenshot 2 bottom cards */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-display">
                    Symptom & Condition Quick Match
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tap a common consultation reason to filter matching specialists
                  </p>
                </div>
                <Activity className="w-5 h-5 text-teal-600" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { title: 'Joint & Bone Pain', spec: 'Orthopedic', tag: 'Orthopedics' },
                  { title: 'Fever & Migraine', spec: 'General Physician', tag: 'Primary Care' },
                  { title: 'Blood Pressure & Heart', spec: 'Cardiologist', tag: 'Cardiology' },
                  { title: 'Child Vaccination', spec: 'Pediatrician', tag: 'Pediatrics' },
                ].map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => setSelectedSpecialization(item.spec)}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:border-teal-500 text-left flex flex-col justify-between gap-3 transition-colors group"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900 leading-snug">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.tag}</div>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="w-7 h-7 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center text-xs font-bold">
                        +
                      </span>
                      <span className="w-7 h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (5 cols): Sticky Doctor Schedule & Slot Booking Panel matching Screenshot 2 Right Phone Screen */}
          {activeDoctor && activeClinic && (
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-md space-y-6 lg:sticky lg:top-24">
              {/* Doctor Profile Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-teal-700">
                    {activeDoctor.specialization}
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900 font-display">
                    {activeDoctor.name}
                  </h2>
                  <div className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-[11px] font-mono text-slate-600 tabular-nums">
                    ID: {activeDoctor.id.toUpperCase()} · Fee: ₹{activeDoctor.consultationFee}
                  </div>
                </div>
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white font-bold text-xl flex items-center justify-center font-display shrink-0 shadow-xs">
                  {activeDoctor.name
                    .replace('Dr.', '')
                    .trim()
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)}
                </div>
              </div>

              {/* ECG Heartbeat Line & Rating Pill matching Screenshot 2 */}
              <div className="space-y-3">
                <svg className="w-full h-7 text-teal-500/50" viewBox="0 0 360 32" fill="none">
                  <path
                    d="M0 16 H90 L105 6 L120 26 L135 4 L150 28 L165 12 L175 16 H360"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <div className="flex items-center justify-between">
                  <span className="px-3.5 py-1.5 rounded-full bg-teal-600 text-white text-xs font-bold font-mono tabular-nums">
                    ★ Rating 4.8
                  </span>
                  <div className="text-xs text-slate-500 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-teal-600" />
                    <span>
                      {activeClinic.locality}, {activeClinic.city}
                    </span>
                  </div>
                </div>
              </div>

              {/* Month Header & 7-Day Date Selector */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900 font-display">
                    {activeDayObj.monthYear}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const idx = weekDays.findIndex((d) => d.iso === selectedDayIso);
                        if (idx > 0) setSelectedDayIso(weekDays[idx - 1].iso);
                      }}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const idx = weekDays.findIndex((d) => d.iso === selectedDayIso);
                        if (idx < weekDays.length - 1) setSelectedDayIso(weekDays[idx + 1].iso);
                      }}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {weekDays.map((d) => {
                    const active = d.iso === selectedDayIso;
                    return (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() => setSelectedDayIso(d.iso)}
                        className={`py-2.5 px-1 rounded-2xl flex flex-col items-center justify-center transition-colors min-h-[58px] ${
                          active
                            ? 'bg-teal-600 text-white font-bold shadow-xs'
                            : 'bg-slate-50 border border-slate-200/80 text-slate-700 hover:border-teal-500'
                        }`}
                      >
                        <span className="text-[10px] opacity-75">{d.dayLabel}</span>
                        <span className="text-xs font-mono font-bold tabular-nums mt-0.5">
                          {d.dateNum}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Today, Availability Time Slots Grid matching Screenshot 2 */}
              <div className="bg-slate-50 border border-slate-200/70 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Selected Date Availability
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                      {selectedDayIso}
                    </div>
                  </div>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    {liveSlots.filter((s) => s.isAvailable !== false).length} Slots Open
                  </span>
                </div>

                {loadingLiveSlots ? (
                  <div className="text-xs text-slate-500 py-4 text-center">
                    Checking live database slots...
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {liveSlots.map((slot) => {
                      const avail = slot.isAvailable !== false;
                      const isPicked = selectedSlotTime === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!avail}
                          onClick={() => setSelectedSlotTime(slot.time)}
                          className={`py-2.5 px-2 rounded-xl text-xs font-mono font-semibold transition-colors tabular-nums ${
                            !avail
                              ? 'bg-slate-200/70 text-slate-400 line-through cursor-not-allowed'
                              : isPicked
                              ? 'bg-white border-2 border-teal-600 text-slate-900 shadow-xs'
                              : 'bg-white border border-slate-200/90 text-slate-600 hover:border-teal-500'
                          }`}
                        >
                          {slot.time}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Clinic Contact & Primary "Book Appointment" Full-Width Teal Button */}
              <div className="space-y-3">
                <div className="text-xs text-slate-500 flex items-center justify-between">
                  <span className="truncate">{activeClinic.name}</span>
                  <span className="font-mono tabular-nums flex items-center gap-1 shrink-0">
                    <Phone className="w-3 h-3 text-teal-600" />
                    {activeClinic.contactNumber}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setBookingTarget({
                      clinic: activeClinic,
                      doctor: activeDoctor,
                      date: selectedDayIso,
                      slot: selectedSlotTime,
                    })
                  }
                  className="w-full py-3.5 px-6 rounded-2xl bg-teal-600 text-white font-bold text-sm hover:bg-teal-700 transition-colors shadow-md min-h-[48px]"
                >
                  Book Appointment {selectedSlotTime ? `(${selectedSlotTime})` : ''}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {bookingTarget && (
        <BookingModal
          clinic={bookingTarget.clinic}
          initialDoctor={bookingTarget.doctor}
          initialDate={bookingTarget.date}
          initialSlot={bookingTarget.slot}
          onClose={() => setBookingTarget(null)}
          onSuccess={() => {
            // Refresh live slots after booking
            if (activeDoctor) {
              awaazApi
                .fetchDoctorSlots(activeDoctor.id, selectedDayIso)
                .then((res) => setLiveSlots(res))
                .catch(() => {});
            }
          }}
        />
      )}
    </div>
  );
}
