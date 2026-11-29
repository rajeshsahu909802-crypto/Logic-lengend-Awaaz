import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Clock,
  User,
  Phone,
  Stethoscope,
  CalendarPlus,
  Home,
} from 'lucide-react';
import {
  ClinicInfo,
  DoctorInfo,
  DoctorSlot,
  AppointmentInfo,
  awaazApi,
} from '../services/api.ts';
import { useAwaaz } from '../context/AwaazContext.tsx';
import { speechSynthesizer } from '../voice/speechProviders.ts';

interface BookingModalProps {
  clinic: ClinicInfo;
  initialDoctor?: DoctorInfo;
  initialDate?: string;
  initialSlot?: string;
  initialPatientName?: string;
  initialPatientPhone?: string;
  onClose: () => void;
  onSuccess: (appointment: AppointmentInfo) => void;
}

export function downloadAppointmentIcs(appt: AppointmentInfo) {
  const dateClean = appt.appointmentDate.replace(/-/g, '');
  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Awaaz Voice Healthcare//EN',
    'BEGIN:VEVENT',
    `UID:${appt.bookingId}@awaaz.demo`,
    `DTSTAMP:${dateClean}T090000Z`,
    `DTSTART:${dateClean}T100000`,
    `SUMMARY:Demo Appointment: ${appt.doctorName} (${appt.specialization})`,
    `LOCATION:${appt.clinicName}, ${appt.clinicLocality}, ${appt.clinicCity}`,
    `DESCRIPTION:Booking ID: ${appt.bookingId} | Patient: ${appt.patientName} (+91 ${appt.patientPhone}) | DEMO MODE`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${appt.bookingId}-appointment.ics`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function BookingModal({
  clinic,
  initialDoctor,
  initialDate,
  initialSlot,
  initialPatientName,
  initialPatientPhone,
  onClose,
  onSuccess,
}: BookingModalProps) {
  const { language, user, refreshAppointments } = useAwaaz();

  const tomorrowStr = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  })();

  const [selectedDoctor, setSelectedDoctor] = useState<DoctorInfo>(
    initialDoctor || clinic.doctors[0]
  );
  const [selectedDate, setSelectedDate] = useState<string>(initialDate || tomorrowStr);
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string>(initialSlot || '');
  const [patientName, setPatientName] = useState<string>(
    initialPatientName || user?.name || ''
  );
  const [patientPhone, setPatientPhone] = useState<string>(
    initialPatientPhone || user?.phone || ''
  );
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedAppt, setConfirmedAppt] = useState<AppointmentInfo | null>(null);
  const [calendarAdded, setCalendarAdded] = useState<boolean>(false);

  useEffect(() => {
    if (!selectedDoctor) return;
    let active = true;
    setLoadingSlots(true);
    awaazApi
      .fetchDoctorSlots(selectedDoctor.id, selectedDate)
      .then((resSlots) => {
        if (!active) return;
        setSlots(resSlots);
        const firstAvail = resSlots.find((s) => s.isAvailable);
        if (initialSlot && resSlots.some((s) => s.time === initialSlot && s.isAvailable)) {
          setSelectedSlot(initialSlot);
        } else if (firstAvail) {
          setSelectedSlot(firstAvail.time);
        } else {
          setSelectedSlot('');
        }
      })
      .catch(() => {
        if (active) setSlots(selectedDoctor.slots);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDoctor, selectedDate, initialSlot]);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanPhone = patientPhone.replace(/\D/g, '').slice(-10);
    if (!patientName.trim() || patientName.trim().length < 2) {
      setErrorMsg('Please enter the patient full name.');
      return;
    }
    if (cleanPhone.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!selectedSlot) {
      setErrorMsg('Please select an available appointment time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const appointment = await awaazApi.createAppointment({
        clinicId: clinic.id,
        doctorId: selectedDoctor.id,
        appointmentDate: selectedDate,
        appointmentTime: selectedSlot,
        patientName: patientName.trim(),
        patientPhone: cleanPhone,
        bookedVia: 'WEB',
        languageUsed: language,
      });

      setConfirmedAppt(appointment);
      await refreshAppointments(cleanPhone);

      const spokenText =
        language === 'hi-IN'
          ? `बधाई हो! आपका डेमो अपॉइंटमेंट ${appointment.doctorName} के साथ ${appointment.appointmentDate} को ${appointment.appointmentTime} पर सफलतापूर्वक बुक हो गया है। आपकी बुकिंग आईडी ${appointment.bookingId} है।`
          : `Your demo appointment with ${appointment.doctorName} on ${appointment.appointmentDate} at ${appointment.appointmentTime} has been confirmed. Your booking ID is ${appointment.bookingId}.`;
      speechSynthesizer.speak(spokenText, language);
      onSuccess(appointment);
    } catch (err: unknown) {
      const apiErr = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setErrorMsg(apiErr || 'Unable to reserve this slot. It may have just been booked.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4 overflow-y-auto">
      <div
        className={`border border-slate-200 rounded-3xl max-w-md w-full p-6 md:p-8 shadow-2xl relative my-8 ${
          confirmedAppt
            ? 'bg-gradient-to-b from-indigo-50/90 via-white to-sky-50/90'
            : 'bg-white'
        }`}
      >
        <button
          onClick={onClose}
          aria-label="Close booking modal"
          className="absolute top-5 right-5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {confirmedAppt ? (
          /* Visual Layout 3: Mount Sinai-Inspired Appointment Confirmed Card */
          <div className="text-center py-4 space-y-6">
            {/* geometric triangular medical crest */}
            <div className="flex flex-col items-center justify-center space-y-2">
              <div className="flex items-center gap-2.5">
                <svg className="w-11 h-11" viewBox="0 0 48 48" fill="none">
                  <path d="M24 6L8 38H16L24 22L32 38H40L24 6Z" fill="#0284C7" />
                  <path d="M24 16L14 38H20L24 29L28 38H34L24 16Z" fill="#E11D48" />
                </svg>
                <div className="text-left leading-tight">
                  <div className="text-lg font-extrabold text-slate-900 font-display tracking-tight">
                    Awaaz
                  </div>
                  <div className="text-xs font-semibold text-slate-500">
                    Care Network · DEMO
                  </div>
                </div>
              </div>
              <h3 className="text-2xl font-semibold text-slate-700 font-display pt-2">
                Appointment confirmed
              </h3>
              <p className="text-xs font-mono text-teal-800 tabular-nums">
                Booking ID: {confirmedAppt.bookingId} · Verified Database Slot
              </p>
            </div>

            {/* Elevated White Doctor Card */}
            <div className="bg-white rounded-2xl p-5 shadow-md border border-slate-100 text-left flex items-start gap-4">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-teal-600 to-sky-700 text-white font-bold text-lg flex items-center justify-center shrink-0 shadow-xs font-display">
                {confirmedAppt.doctorName
                  .replace('Dr.', '')
                  .trim()
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)}
              </div>
              <div className="space-y-1 min-w-0 flex-1">
                <div className="text-base text-slate-900 truncate">
                  <strong className="font-bold">{confirmedAppt.doctorName}</strong>{' '}
                  <span className="text-slate-500 font-normal">
                    {confirmedAppt.specialization}
                  </span>
                </div>
                <div className="text-xs text-slate-500 truncate">
                  {confirmedAppt.clinicName}, {confirmedAppt.clinicLocality}, {confirmedAppt.clinicCity}
                </div>
                <div className="pt-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-700 font-mono tabular-nums">
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {confirmedAppt.appointmentDate} @ {confirmedAppt.appointmentTime}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 pt-1 tabular-nums">
                  Patient: {confirmedAppt.patientName} (+91 {confirmedAppt.patientPhone}) · Fee: ₹{confirmedAppt.consultationFee}
                </div>
              </div>
            </div>

            {/* Pill Action Buttons ("Add to calendar" & "Go home") */}
            <div className="max-w-xs mx-auto space-y-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  downloadAppointmentIcs(confirmedAppt);
                  setCalendarAdded(true);
                }}
                className="w-full py-3 px-6 rounded-full border-2 border-sky-600 text-sky-700 font-semibold text-sm hover:bg-sky-50 transition-colors flex items-center justify-center gap-2 min-h-[46px]"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>{calendarAdded ? 'Calendar Invite Downloaded (.ics)' : 'Add to calendar'}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 px-6 rounded-full bg-sky-600 text-white font-semibold text-sm hover:bg-sky-700 transition-colors flex items-center justify-center gap-2 shadow-md min-h-[46px]"
              >
                <Home className="w-4 h-4" />
                <span>Go home</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirmBooking} className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-amber-800 mb-1">
                DEMO CLINIC BOOKING · SAMPLE ENVIRONMENT
              </p>
              <h3 className="text-xl font-bold text-slate-900 font-display">
                {clinic.name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {clinic.address} · {clinic.locality}, {clinic.city}
              </p>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-800 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Step 1: Select Doctor */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                1. Select Doctor
              </label>
              <div className="grid grid-cols-1 gap-2">
                {clinic.doctors.map((doc) => {
                  const isSelected = selectedDoctor?.id === doc.id;
                  return (
                    <button
                      type="button"
                      key={doc.id}
                      onClick={() => setSelectedDoctor(doc)}
                      className={`p-3.5 rounded-xl border text-left transition-colors flex items-center justify-between min-h-[56px] ${
                        isSelected
                          ? 'border-teal-700 bg-teal-50/60 text-slate-900'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Stethoscope className="w-4 h-4 text-teal-700 shrink-0" />
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            {doc.name}
                          </div>
                          <div className="text-xs text-slate-500">
                            {doc.specialization} · {doc.specializationHi}
                          </div>
                        </div>
                      </div>
                      <span className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
                        ₹{doc.consultationFee}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Select Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                2. Select Appointment Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="date"
                  value={selectedDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-teal-700 font-mono tabular-nums min-h-[44px]"
                  required
                />
              </div>
            </div>

            {/* Step 3: Select Available Slot */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                3. Select Available Time Slot
              </label>
              {loadingSlots ? (
                <div className="text-xs text-slate-500 py-3">Checking live slot availability...</div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {slots.map((slot) => {
                    const avail = slot.isAvailable !== false;
                    const active = selectedSlot === slot.time;
                    return (
                      <button
                        type="button"
                        key={slot.time}
                        disabled={!avail}
                        onClick={() => setSelectedSlot(slot.time)}
                        className={`px-3 py-2.5 rounded-xl text-xs font-mono font-medium transition-colors flex items-center justify-center gap-1.5 min-h-[44px] tabular-nums whitespace-nowrap ${
                          !avail
                            ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed line-through'
                            : active
                            ? 'bg-teal-700 text-white border border-teal-700 font-semibold'
                            : 'bg-white text-slate-800 border border-slate-300 hover:border-teal-600'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>{slot.time}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 4: Patient Name & Contact */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  4. Patient Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    placeholder="e.g. Ramesh Verma"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-teal-700 min-h-[44px]"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  5. 10-Digit Mobile Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="tel"
                    placeholder="e.g. 9826012345"
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-teal-700 font-mono tabular-nums min-h-[44px]"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Summary & Submit */}
            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !selectedSlot}
                className="px-6 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 disabled:opacity-50 transition-colors min-h-[44px] whitespace-nowrap"
              >
                {submitting ? 'Reserving Slot...' : 'Confirm Demo Booking'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
