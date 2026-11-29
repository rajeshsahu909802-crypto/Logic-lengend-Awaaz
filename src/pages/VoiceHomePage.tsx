import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  RotateCcw,
  Send,
  AlertTriangle,
  Calendar,
  MapPin,
  Stethoscope,
  User,
  Phone,
  ArrowRight,
  XCircle,
  Play,
  Sparkles,
  CalendarPlus,
  Home,
  UserPlus,
  LogIn,
} from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext.tsx';
import {
  ConversationMachineState,
  SupportedLanguage,
  speechRecognizer,
  speechSynthesizer,
} from '../voice/speechProviders.ts';
import {
  awaazApi,
  BookingDraftContext,
  ClinicInfo,
  AppointmentInfo,
} from '../services/api.ts';
import { BookingModal, downloadAppointmentIcs } from '../components/BookingModal.tsx';
import { DoctorAvatar } from '../components/DoctorAvatar.tsx';
import {
  HeartVitalsPillarIcon,
  StethoscopeConsultPillarIcon,
  AppleNutritionPillarIcon,
  LotusWellnessPillarIcon,
  RadialWellnessGauge,
} from '../components/SuperAppPillarIcons.tsx';

const STATE_LABELS: Record<
  ConversationMachineState,
  { en: string; hi: string; shortStatus: string; descriptionEn: string; descriptionHi: string }
> = {
  IDLE: {
    en: 'IDLE · Ready to Listen',
    hi: 'तैयार (IDLE) · बोलने के लिए माइक दबाएं',
    shortStatus: 'Tap Mic to Speak...',
    descriptionEn: 'Tap the glowing microphone button or run the 5-Step Voice Demo below.',
    descriptionHi: 'डॉक्टर का अपॉइंटमेंट बुक करने के लिए माइक बटन दबाएं।',
  },
  LISTENING: {
    en: 'LISTENING · Speak Naturally',
    hi: 'सुन रहा हूँ (LISTENING) · कृपया बोलें...',
    shortStatus: 'Listening...',
    descriptionEn: 'Speak naturally in Hindi, English, or Hinglish...',
    descriptionHi: 'आप हिंदी, इंग्लिश या हिंग्लिश में बात कर सकते हैं...',
  },
  PROCESSING: {
    en: 'PROCESSING · AI Assistant Thinking',
    hi: 'आवाज़ एआई समझ रहा है (PROCESSING)...',
    shortStatus: 'Processing...',
    descriptionEn: 'Extracting doctor specialization, locality, and checking real-time slot availability...',
    descriptionHi: 'आपके क्षेत्र में उपलब्ध डॉक्टर और समय स्लॉट खोजे जा रहे हैं...',
  },
  SPEAKING: {
    en: 'SPEAKING · Awaaz is Responding',
    hi: 'आवाज़ बोल रहा है (SPEAKING)...',
    shortStatus: 'Speaking...',
    descriptionEn: 'Listen to Awaaz or read the spoken response in the transcript.',
    descriptionHi: 'आवाज़ का जवाब सुनें या स्क्रीन पर पढ़ें।',
  },
  WAITING_FOR_CONFIRMATION: {
    en: 'WAITING FOR CONFIRMATION · Verify Details',
    hi: 'पुष्टि की प्रतीक्षा (WAITING FOR CONFIRMATION)',
    shortStatus: 'Waiting for Confirmation...',
    descriptionEn: 'Verify your name, 10-digit mobile number, and slot to complete booking.',
    descriptionHi: 'कृपया बुकिंग पक्की करने के लिए अपना नाम और मोबाइल नंबर कन्फर्म करें।',
  },
  BOOKING: {
    en: 'BOOKING · Reserving Clinic Slot',
    hi: 'बुकिंग हो रही है (BOOKING)...',
    shortStatus: 'Reserving Slot...',
    descriptionEn: 'Atomically verifying and locking your appointment slot in the database...',
    descriptionHi: 'डेटाबेस में आपका अपॉइंटमेंट स्लॉट सुरक्षित किया जा रहा है...',
  },
  BOOKED: {
    en: 'BOOKED · Appointment Confirmed',
    hi: 'अपॉइंटमेंट बुक हो गया (BOOKED)',
    shortStatus: 'Appointment Confirmed',
    descriptionEn: 'Your demo appointment is confirmed and saved in the database.',
    descriptionHi: 'आपका डेमो अपॉइंटमेंट सफलतापूर्वक बुक हो चुका है।',
  },
  ERROR: {
    en: 'ERROR · Action Required',
    hi: 'त्रुटि (ERROR) · कृपया पुनः प्रयास करें',
    shortStatus: 'Tap Mic to Retry',
    descriptionEn: 'Please check the notice below and retry or type your request.',
    descriptionHi: 'कृपया नीचे दिया गया संदेश देखें और दोबारा कोशिश करें।',
  },
};

const QUICK_VOICE_STEPS = [
  {
    step: '01. Start Booking (Hinglish)',
    utterance: 'Namaste Awaaz, mujhe kal doctor ka appointment book karna hai.',
  },
  {
    step: '02. Choose Doctor',
    utterance: 'General physician.',
  },
  {
    step: '03. Specify Area (Indore / Jabalpur)',
    utterance: 'Vijay Nagar, Indore.',
  },
  {
    step: '03B. Jabalpur Area (Napier Town)',
    utterance: 'Napier Town, Jabalpur.',
  },
  {
    step: '04. Evening Slot',
    utterance: 'Haan, shaam 6 baje ke baad.',
  },
  {
    step: '05. Confirm & Provide Details',
    utterance: 'Haan book kar do. Mera naam Ramesh Verma hai aur mobile number 9826012345 hai.',
  },
];

const WAVE_BAR_HEIGHTS = [16, 28, 42, 24, 56, 78, 48, 92, 64, 100, 72, 86, 52, 68, 38, 26, 18];

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

export function VoiceHomePage() {
  const {
    language,
    setLanguage,
    user,
    openAuthModal,
    clinics,
    appointments,
    refreshAppointments,
    voiceHistory,
    appendVoiceTurn,
    clearVoiceHistory,
  } = useAwaaz();

  const [machineState, setMachineState] = useState<ConversationMachineState>('IDLE');
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [manualInput, setManualInput] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isEmergencyAlert, setIsEmergencyAlert] = useState<boolean>(false);
  const [engineMode, setEngineMode] = useState<'GEMINI_AI' | 'DETERMINISTIC_FALLBACK'>('GEMINI_AI');
  const [ttsMuted, setTtsMuted] = useState<boolean>(false);
  const [autoDemoRunning, setAutoDemoRunning] = useState<boolean>(false);
  const [calendarDownloaded, setCalendarDownloaded] = useState<boolean>(false);

  const [draftContext, setDraftContext] = useState<BookingDraftContext>({
    date: getTomorrowIso(),
  });

  const draftContextRef = useRef<BookingDraftContext>(draftContext);
  useEffect(() => {
    draftContextRef.current = draftContext;
  }, [draftContext]);

  const [matchedCandidates, setMatchedCandidates] = useState<
    Array<{
      clinicId: string;
      clinicName: string;
      locality: string;
      city: string;
      doctorId: string;
      doctorName: string;
      specialization: string;
      consultationFee: number;
      availableSlots: string[];
    }>
  >([]);

  const [latestBookedAppt, setLatestBookedAppt] = useState<AppointmentInfo | null>(null);
  const [modalClinic, setModalClinic] = useState<ClinicInfo | null>(null);

  const speechSupported = speechRecognizer.isSupported();
  const isSubmittingRef = useRef(false);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [voiceHistory]);

  const speakAssistantReply = useCallback(
    (text: string, lang: SupportedLanguage, nextStateAfterSpeak: ConversationMachineState) => {
      if (ttsMuted) {
        setMachineState(nextStateAfterSpeak);
        return;
      }
      setMachineState('SPEAKING');
      speechSynthesizer.speak(
        text,
        lang,
        () => setMachineState('SPEAKING'),
        () => setMachineState(nextStateAfterSpeak),
        () => setMachineState(nextStateAfterSpeak)
      );
    },
    [ttsMuted]
  );

  const executeAtomicBooking = useCallback(
    async (finalCtx: BookingDraftContext, lang: SupportedLanguage) => {
      if (
        !finalCtx.selectedClinicId ||
        !finalCtx.selectedDoctorId ||
        !finalCtx.selectedTimeSlot ||
        !finalCtx.patientName ||
        !finalCtx.patientPhone
      ) {
        return;
      }

      setMachineState('BOOKING');
      try {
        const booked = await awaazApi.createAppointment({
          clinicId: finalCtx.selectedClinicId,
          doctorId: finalCtx.selectedDoctorId,
          appointmentDate: finalCtx.date || getTomorrowIso(),
          appointmentTime: finalCtx.selectedTimeSlot,
          patientName: finalCtx.patientName,
          patientPhone: finalCtx.patientPhone,
          bookedVia: 'VOICE',
          languageUsed: lang,
        });

        setCalendarDownloaded(false);
        setLatestBookedAppt(booked);
        await refreshAppointments(finalCtx.patientPhone);

        const successMsg =
          lang === 'hi-IN'
            ? `आपका अपॉइंटमेंट सफलतापूर्वक बुक हो गया है! ${booked.doctorName} (${booked.clinicName}) के साथ ${booked.appointmentDate} को ${booked.appointmentTime} का स्लॉट कन्फर्म हो चुका है। आपकी बुकिंग आईडी ${booked.bookingId} स्क्रीन पर उपलब्ध है।`
            : `Your appointment has been successfully booked! Your ${booked.appointmentTime} slot on ${booked.appointmentDate} with ${booked.doctorName} at ${booked.clinicName} is confirmed. Booking ID ${booked.bookingId} is displayed on your screen.`;

        appendVoiceTurn('assistant', successMsg, lang);
        speakAssistantReply(successMsg, lang, 'BOOKED');
      } catch (err: unknown) {
        const errText =
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
          'Could not reserve that slot because it is no longer available. Please pick another time.';
        setErrorMessage(errText);
        appendVoiceTurn('assistant', errText, lang);
        speakAssistantReply(errText, lang, 'ERROR');
      }
    },
    [appendVoiceTurn, refreshAppointments, speakAssistantReply]
  );

  const handleUserUtterance = useCallback(
    async (rawText: string, overrideContext?: BookingDraftContext) => {
      const trimmed = rawText.trim();
      if (!trimmed || isSubmittingRef.current) return;

      isSubmittingRef.current = true;
      setErrorMessage(null);
      setInterimTranscript('');

      let activeContext = overrideContext || draftContextRef.current;
      if (latestBookedAppt && !overrideContext) {
        setLatestBookedAppt(null);
        activeContext = { date: getTomorrowIso() };
        setDraftContext(activeContext);
        draftContextRef.current = activeContext;
      }

      appendVoiceTurn('user', trimmed, language);
      setMachineState('PROCESSING');

      try {
        const historyForApi = voiceHistory.slice(-6).map((h) => ({
          role: h.role,
          text: h.text,
        }));

        const aiRes = await awaazApi.sendVoiceMessage({
          message: trimmed,
          language,
          context: activeContext,
          history: historyForApi,
        });

        setEngineMode(aiRes.engine_mode);
        if (aiRes.matched_candidates) {
          setMatchedCandidates(aiRes.matched_candidates);
        }

        if (aiRes.is_emergency) {
          setIsEmergencyAlert(true);
          appendVoiceTurn('assistant', aiRes.assistant_reply, language);
          speakAssistantReply(aiRes.assistant_reply, language, 'ERROR');
          return;
        }

        if (aiRes.intent === 'CANCEL_APPOINTMENT') {
          const resetCtx = { date: getTomorrowIso() };
          setDraftContext(resetCtx);
          draftContextRef.current = resetCtx;
          setLatestBookedAppt(null);
          appendVoiceTurn('assistant', aiRes.assistant_reply, language);
          speakAssistantReply(aiRes.assistant_reply, language, 'IDLE');
          return;
        }

        const updatedContext: BookingDraftContext = {
          intent: aiRes.intent,
          specialization: aiRes.specialization,
          location: aiRes.location,
          date: aiRes.date || getTomorrowIso(),
          time_preference: aiRes.time_preference,
          selectedClinicId: aiRes.selectedClinicId,
          selectedDoctorId: aiRes.selectedDoctorId,
          selectedTimeSlot: aiRes.selectedTimeSlot,
          patientName: aiRes.patientName,
          patientPhone: aiRes.patientPhone,
        };
        setDraftContext(updatedContext);
        draftContextRef.current = updatedContext;

        appendVoiceTurn('assistant', aiRes.assistant_reply, language);

        if (aiRes.ready_to_book) {
          await executeAtomicBooking(updatedContext, language);
        } else {
          const targetState: ConversationMachineState = aiRes.requires_confirmation
            ? 'WAITING_FOR_CONFIRMATION'
            : 'IDLE';
          speakAssistantReply(aiRes.assistant_reply, language, targetState);
        }
      } catch {
        const fallbackErr =
          language === 'hi-IN'
            ? 'क्षमा करें, सर्वर से संपर्क करने में समस्या आई। कृपया पुनः प्रयास करें।'
            : 'Sorry, we encountered a temporary issue processing your voice request. Please retry.';
        setErrorMessage(fallbackErr);
        setMachineState('ERROR');
      } finally {
        isSubmittingRef.current = false;
      }
    },
    [appendVoiceTurn, executeAtomicBooking, language, latestBookedAppt, speakAssistantReply, voiceHistory]
  );

  const runAutoGuidedDemo = async () => {
    if (autoDemoRunning || isSubmittingRef.current) return;
    setAutoDemoRunning(true);
    speechRecognizer.stopListening();
    speechSynthesizer.stop();
    setErrorMessage(null);
    setIsEmergencyAlert(false);
    setLatestBookedAppt(null);

    const freshCtx: BookingDraftContext = { date: getTomorrowIso() };
    setDraftContext(freshCtx);
    draftContextRef.current = freshCtx;

    const demoSteps = [
      'Namaste Awaaz, mujhe kal doctor ka appointment book karna hai.',
      'General physician.',
      'Vijay Nagar, Indore.',
      'Haan, shaam 6 baje ke baad.',
      'Haan book kar do. Mera naam Ramesh Verma hai aur mobile number 9826012345 hai.',
    ];

    try {
      for (let i = 0; i < demoSteps.length; i++) {
        await handleUserUtterance(demoSteps[i], draftContextRef.current);
        if (i < demoSteps.length - 1) {
          await new Promise((r) => setTimeout(r, 1500));
        }
      }
    } finally {
      setAutoDemoRunning(false);
    }
  };

  const toggleMicrophone = () => {
    setErrorMessage(null);
    setIsEmergencyAlert(false);

    if (machineState === 'LISTENING') {
      speechRecognizer.stopListening();
      setMachineState('IDLE');
      return;
    }

    speechSynthesizer.stop();

    if (!speechSupported) {
      setMachineState('ERROR');
      setErrorMessage(
        'Browser speech recognition is not supported in this browser environment. Please use the Quick Voice Simulator buttons or manual input box below.'
      );
      return;
    }

    setInterimTranscript('');
    setMachineState('LISTENING');

    speechRecognizer.startListening(
      language,
      (interim) => {
        setInterimTranscript(interim);
      },
      (finalText) => {
        setInterimTranscript('');
        handleUserUtterance(finalText);
      },
      (errMsg) => {
        setErrorMessage(errMsg);
        setMachineState('ERROR');
      },
      () => {
        setMachineState((prev) => (prev === 'LISTENING' ? 'IDLE' : prev));
      }
    );
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    const text = manualInput;
    setManualInput('');
    handleUserUtterance(text);
  };

  const handleResetConversation = () => {
    speechRecognizer.stopListening();
    speechSynthesizer.stop();
    setMachineState('IDLE');
    setErrorMessage(null);
    setIsEmergencyAlert(false);
    setLatestBookedAppt(null);
    setMatchedCandidates([]);
    const resetCtx = { date: getTomorrowIso() };
    setDraftContext(resetCtx);
    draftContextRef.current = resetCtx;
    clearVoiceHistory();
  };

  const canConfirmDirectly = Boolean(
    draftContext.selectedClinicId &&
      draftContext.selectedDoctorId &&
      draftContext.selectedTimeSlot &&
      draftContext.patientName &&
      draftContext.patientPhone &&
      draftContext.patientPhone.length === 10 &&
      !latestBookedAppt
  );

  const confirmedAppointments = appointments.filter((a) => a.status === 'CONFIRMED');
  const currentStateInfo = STATE_LABELS[machineState];
  const topMatchedCandidate = matchedCandidates[0];
  const latestAssistantTurn = [...voiceHistory].reverse().find((t) => t.role === 'assistant');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 md:py-10 space-y-10">
      {/* Visible Demo Mode & Medical Disclaimer Bar */}
      <div className="bg-amber-50/90 border border-amber-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-amber-900">
        <div>
          <span className="font-bold">DEMO ENVIRONMENT</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span>
            All clinics, doctors, and bookings are sample entries for prototype testing. Awaaz does not provide medical diagnosis—for medical emergencies dial <strong>108</strong> or <strong>112</strong>.
          </span>
        </div>
        <div className="font-mono text-[11px] text-amber-800 shrink-0 tabular-nums">
          Active Engine: {engineMode === 'GEMINI_AI' ? 'Gemini Conversational AI' : 'Deterministic Hindi/English Engine'}
        </div>
      </div>

      {/* Emergency Triage Banner if triggered */}
      {isEmergencyAlert && (
        <div className="bg-red-50 border border-red-300 rounded-2xl p-5 flex items-start gap-4 text-red-900">
          <AlertTriangle className="w-7 h-7 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-base font-bold font-display">
              Medical Emergency Detected — Call 108 or 112 Immediately
            </h2>
            <p className="text-sm text-red-800">
              Awaaz is an appointment booking assistant and cannot diagnose or treat medical emergencies. Please contact emergency ambulance services (108 / 112) or visit the nearest hospital emergency ward immediately.
            </p>
          </div>
        </div>
      )}

      {/* Main 2-Column Split:
          Left (7 cols): Screenshot #1 Deep-Navy AI VOICE ASSISTANT Stage + Voice Simulator
          Right (5 cols): Screenshot #3 Booking Confirmation Card (when booked) + Live Checklist & Transcript */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* LEFT COLUMN (7 cols): Deep-Navy AI Voice Assistant Stage matching Screenshot 1 */}
        <section className="lg:col-span-7 bg-[#030D22] text-white border border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col justify-between shadow-xl relative overflow-hidden">
          {/* Subtle Ambient Radial Blue Glow & Wave Lines Background matching Screenshot 1 */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-25"
          >
            <div className="w-96 h-96 rounded-full bg-sky-500/30 blur-3xl" />
          </div>
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 w-full h-64 opacity-20"
            viewBox="0 0 800 220"
            fill="none"
          >
            <path
              d="M0 110 C 160 30, 280 190, 440 110 C 600 30, 680 180, 800 110"
              stroke="#38BDF8"
              strokeWidth="2"
            />
            <path
              d="M0 130 C 180 190, 300 40, 480 120 C 620 185, 710 50, 800 120"
              stroke="#0284C7"
              strokeWidth="1.5"
            />
            <path
              d="M0 90 C 140 150, 290 20, 460 100 C 610 170, 700 40, 800 95"
              stroke="#7DD3FC"
              strokeWidth="1"
            />
          </svg>

          {/* Top Bar inside Voice Stage */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
            <div>
              <p className="text-xs font-semibold text-sky-400 tracking-wider">
                AWAAZ · SPEAK. FIND. BOOK.
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {language === 'hi-IN'
                  ? 'बोलकर डॉक्टर का अपॉइंटमेंट बुक करें'
                  : 'Multilingual Voice Healthcare Assistant'}
              </p>
            </div>

            {/* Language Switcher & TTS Audio Toggle */}
            <div className="flex items-center gap-2">
              <div className="flex items-center p-1 bg-slate-900/90 border border-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setLanguage('hi-IN')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors min-h-[36px] whitespace-nowrap ${
                    language === 'hi-IN'
                      ? 'bg-sky-500 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  हिंदी / Hinglish
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en-IN')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors min-h-[36px] whitespace-nowrap ${
                    language === 'en-IN'
                      ? 'bg-sky-500 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  English (IN)
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!ttsMuted) speechSynthesizer.stop();
                  setTtsMuted(!ttsMuted);
                }}
                title={ttsMuted ? 'Unmute Spoken Responses' : 'Mute Spoken Responses'}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 text-sky-400 hover:bg-slate-800 transition-colors"
              >
                {ttsMuted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4 text-sky-400" />}
              </button>
            </div>
          </div>

          {/* Center AI VOICE ASSISTANT Hero matching Screenshot 1 */}
          <div className="relative z-10 my-6 flex flex-col items-center text-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-[11px] font-bold tracking-widest text-sky-300 uppercase mb-3">
              <Sparkles className="w-3 h-3 text-sky-400" />
              <span>Voice-First Healthcare AI · Hindi · English · Hinglish</span>
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-wider text-white font-display leading-tight drop-shadow-[0_2px_18px_rgba(56,189,248,0.35)]">
              AI VOICE
              <br />
              ASSISTANT
            </h1>

            {/* 6-Step Visual State Machine Progress Strip */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 px-2">
              {(
                [
                  { key: 'IDLE', label: '1. Ready' },
                  { key: 'LISTENING', label: '2. Listening' },
                  { key: 'PROCESSING', label: '3. AI Parsing' },
                  { key: 'SPEAKING', label: '4. Speaking' },
                  { key: 'WAITING_FOR_CONFIRMATION', label: '5. Confirm' },
                  { key: 'BOOKED', label: '6. Booked' },
                ] as const
              ).map((step) => {
                const isCurrent =
                  machineState === step.key ||
                  (step.key === 'BOOKED' && machineState === 'BOOKING');
                return (
                  <span
                    key={step.key}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold transition-all ${
                      isCurrent
                        ? 'bg-sky-400 text-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.8)] scale-105'
                        : 'bg-slate-900/80 text-slate-400 border border-slate-800'
                    }`}
                  >
                    {step.label}
                  </span>
                );
              })}
            </div>

            {/* Glowing Cyan Equalizer Waveform Bars */}
            <div
              aria-hidden="true"
              className="h-28 flex items-center justify-center gap-2 sm:gap-2.5 my-6 px-4"
            >
              {WAVE_BAR_HEIGHTS.map((heightPct, idx) => {
                const isActive =
                  machineState === 'LISTENING' ||
                  machineState === 'SPEAKING' ||
                  machineState === 'PROCESSING' ||
                  machineState === 'BOOKING';
                return (
                  <div
                    key={idx}
                    style={{
                      height: isActive ? `${heightPct}%` : `${Math.max(18, Math.round(heightPct * 0.45))}%`,
                      animationDelay: `${(idx % 6) * 0.12}s`,
                    }}
                    className={`w-1.5 sm:w-2 rounded-full transition-all duration-300 ${
                      isActive
                        ? 'bg-gradient-to-t from-sky-500 via-cyan-300 to-white shadow-[0_0_16px_rgba(56,189,248,0.95)] animate-voice-wave'
                        : 'bg-sky-500/60 shadow-[0_0_8px_rgba(56,189,248,0.35)]'
                    }`}
                  />
                );
              })}
            </div>

            {/* Status Headline ("Listening...") */}
            <div className="space-y-1.5 mb-7">
              <div className="text-xl sm:text-2xl font-semibold text-sky-100 tracking-wide font-display">
                {currentStateInfo.shortStatus}
              </div>
              <div className="text-xs font-mono text-sky-400/90">
                {language === 'hi-IN' ? currentStateInfo.hi : currentStateInfo.en}
              </div>
              {latestAssistantTurn && (
                <p className="text-xs sm:text-sm text-slate-200 max-w-lg mx-auto pt-1.5 leading-relaxed bg-slate-900/60 border border-slate-800/90 px-4 py-2.5 rounded-2xl">
                  “{latestAssistantTurn.text}”
                </p>
              )}
            </div>

            {/* Circular Glowing Blue Microphone Button with Concentric Sonar Rings */}
            <div className="relative flex items-center justify-center my-1">
              <div
                className={`absolute -inset-6 rounded-full border pointer-events-none transition-all duration-500 ${
                  machineState === 'LISTENING'
                    ? 'border-red-400/40 bg-red-500/10 animate-ping'
                    : 'border-sky-400/20 bg-sky-400/5 animate-pulse-ring'
                }`}
              />
              <div
                className={`absolute -inset-3 rounded-full border pointer-events-none transition-all duration-300 ${
                  machineState === 'LISTENING'
                    ? 'border-red-400/60 bg-red-500/15'
                    : 'border-sky-400/35 bg-sky-500/10'
                }`}
              />
              <button
                type="button"
                onClick={toggleMicrophone}
                aria-label={machineState === 'LISTENING' ? 'Stop listening' : 'Start speaking'}
                className={`relative z-10 w-20 h-20 sm:w-24 sm:h-24 rounded-full flex flex-col items-center justify-center transition-all active:scale-95 cursor-pointer border-2 ${
                  machineState === 'LISTENING'
                    ? 'bg-gradient-to-b from-red-500 to-red-700 border-red-300 text-white shadow-[0_0_40px_rgba(239,68,68,0.85)]'
                    : 'bg-gradient-to-b from-sky-400 via-sky-500 to-blue-600 border-sky-200 text-white shadow-[0_0_40px_rgba(56,189,248,0.75)] hover:from-sky-300 hover:to-blue-500 hover:scale-105'
                }`}
              >
                {machineState === 'LISTENING' ? (
                  <MicOff className="w-9 h-9" />
                ) : (
                  <Mic className="w-9 h-9" />
                )}
              </button>
            </div>

            {/* Live Interim Recognized Speech */}
            {interimTranscript && (
              <div className="mt-4 px-4 py-2 bg-sky-950/90 border border-sky-500/40 rounded-xl text-sm text-sky-200 font-medium max-w-lg">
                “{interimTranscript}...”
              </div>
            )}

            {/* Speech Recognition Error Notice */}
            {errorMessage && (
              <div className="mt-4 p-3.5 bg-red-950/90 border border-red-500/40 rounded-xl text-xs text-red-200 max-w-lg text-left flex items-start justify-between gap-3">
                <div>
                  <div className="font-bold mb-0.5 text-red-100">Voice Input Notice</div>
                  <p>{errorMessage}</p>
                </div>
                <button
                  type="button"
                  onClick={toggleMicrophone}
                  className="px-3 py-1.5 bg-red-900 border border-red-400/40 rounded-lg font-semibold text-white hover:bg-red-800 shrink-0 min-h-[34px]"
                >
                  Retry
                </button>
              </div>
            )}
          </div>

          {/* Bottom Interactive Voice Simulator & Text Input inside Voice Stage */}
          <div className="relative z-10 border-t border-slate-800/90 pt-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300">
                Quick Voice Flow Simulator (Tap any phrase or run full auto-booking demo):
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={autoDemoRunning}
                  onClick={runAutoGuidedDemo}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-xs font-semibold text-sky-300 hover:bg-sky-500/30 disabled:opacity-50 min-h-[36px] whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{autoDemoRunning ? 'Running Voice Demo...' : 'Run Full 5-Step Voice Demo'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetConversation}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white min-h-[36px] px-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {QUICK_VOICE_STEPS.map((item) => (
                <button
                  key={item.step}
                  type="button"
                  disabled={autoDemoRunning}
                  onClick={() => handleUserUtterance(item.utterance)}
                  className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-sky-500/60 hover:bg-slate-800/80 text-left transition-colors group disabled:opacity-50"
                >
                  <div className="text-[11px] font-semibold text-sky-400">
                    {item.step}
                  </div>
                  <div className="text-xs text-slate-300 truncate group-hover:text-white">
                    “{item.utterance}”
                  </div>
                </button>
              ))}
            </div>

            {/* Manual Text Fallback */}
            <form onSubmit={handleManualSubmit} className="pt-1 flex items-center gap-2">
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder={
                  language === 'hi-IN'
                    ? 'या यहाँ टाइप करें (जैसे: विजय नगर इंदौर में जनरल फिजिशियन कल शाम 6:30 बजे)...'
                    : 'Or type here (e.g., Book General Physician in Vijay Nagar Indore tomorrow 6:30 PM)...'
                }
                className="flex-1 px-4 py-2.5 text-sm bg-slate-900/90 border border-slate-700 text-white placeholder:text-slate-500 rounded-xl focus:outline-none focus:border-sky-400 min-h-[46px]"
              />
              <button
                type="submit"
                disabled={autoDemoRunning}
                className="px-5 py-2.5 rounded-xl bg-sky-500 text-white text-sm font-semibold hover:bg-sky-400 transition-colors inline-flex items-center gap-2 min-h-[46px] shrink-0"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </section>

        {/* RIGHT COLUMN (5 cols): Screenshot #3 Booking Confirmation Screen (when booked) + Live Voice Checklist & Transcript */}
        <section className="lg:col-span-5 flex flex-col gap-6">
          {/* Screenshot #3: Pastel Appointment Confirmed Card when booking succeeds */}
          {latestBookedAppt ? (
            <div className="bg-gradient-to-b from-indigo-50/90 via-white to-sky-50/90 border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-md text-center space-y-5">
              <div className="flex flex-col items-center justify-center space-y-1.5">
                <div className="flex items-center gap-2">
                  <svg className="w-10 h-10" viewBox="0 0 48 48" fill="none">
                    <path d="M24 6L8 38H16L24 22L32 38H40L24 6Z" fill="#0284C7" />
                    <path d="M24 16L14 38H20L24 29L28 38H34L24 16Z" fill="#E11D48" />
                  </svg>
                  <div className="text-left leading-tight">
                    <div className="text-base font-extrabold text-slate-900 font-display">
                      Awaaz
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      Care Network · DEMO
                    </div>
                  </div>
                </div>
                <h2 className="text-2xl font-semibold text-slate-700 font-display pt-1">
                  Appointment confirmed
                </h2>
                <p className="text-xs font-mono text-teal-800 tabular-nums">
                  Booking ID: {latestBookedAppt.bookingId}
                </p>
              </div>

              {/* Elevated White Doctor Details Card */}
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-left flex items-start gap-3.5">
                <DoctorAvatar
                  name={latestBookedAppt.doctorName}
                  specialization={latestBookedAppt.specialization}
                  size="md"
                />
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="text-sm text-slate-900 truncate">
                    <strong className="font-bold">{latestBookedAppt.doctorName}</strong>{' '}
                    <span className="text-slate-500">{latestBookedAppt.specialization}</span>
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {latestBookedAppt.clinicName}, {latestBookedAppt.clinicLocality}, {latestBookedAppt.clinicCity}
                  </div>
                  <div className="pt-1 flex items-center gap-1.5 text-xs font-bold text-emerald-700 font-mono tabular-nums">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {latestBookedAppt.appointmentDate} @ {latestBookedAppt.appointmentTime}
                    </span>
                  </div>
                </div>
              </div>

              <div className="max-w-xs mx-auto space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    downloadAppointmentIcs(latestBookedAppt);
                    setCalendarDownloaded(true);
                  }}
                  className="w-full py-2.5 px-5 rounded-full border-2 border-sky-600 text-sky-700 font-semibold text-xs hover:bg-sky-50 transition-colors flex items-center justify-center gap-2 min-h-[42px]"
                >
                  <CalendarPlus className="w-4 h-4" />
                  <span>{calendarDownloaded ? 'Downloaded Calendar (.ics)' : 'Add to calendar'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetConversation}
                  className="w-full py-2.5 px-5 rounded-full bg-sky-600 text-white font-semibold text-xs hover:bg-sky-700 transition-colors flex items-center justify-center gap-2 shadow-xs min-h-[42px]"
                >
                  <Home className="w-4 h-4" />
                  <span>Book Another Appointment</span>
                </button>
              </div>
            </div>
          ) : (
            /* Live Extracted Appointment State Card */
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                <div>
                  <h2 className="text-base font-bold text-slate-900 font-display">
                    Live Voice Booking Checklist
                  </h2>
                  <p className="text-xs text-slate-500">
                    Speak or tap any option to complete your reservation
                  </p>
                </div>
                {(draftContext.specialization || draftContext.location) && (
                  <button
                    type="button"
                    onClick={handleResetConversation}
                    className="text-xs font-semibold text-red-700 hover:underline flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <span className="text-xs text-slate-500 flex items-center gap-2">
                    <Stethoscope className="w-4 h-4 text-teal-700" />
                    <span>Specialization</span>
                  </span>
                  <span className="font-semibold text-slate-900">
                    {draftContext.specialization || 'Ask / Select below'}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <span className="text-xs text-slate-500 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-teal-700" />
                    <span>Locality & City</span>
                  </span>
                  <span className="font-semibold text-slate-900">
                    {draftContext.location || 'Ask / Select below'}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <span className="text-xs text-slate-500 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-teal-700" />
                    <span>Date & Time Slot</span>
                  </span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {draftContext.date}{' '}
                    {draftContext.selectedTimeSlot ? `· ${draftContext.selectedTimeSlot}` : '· Select time'}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5">
                  <span className="text-xs text-slate-500 flex items-center gap-2">
                    <User className="w-4 h-4 text-teal-700" />
                    <span>Patient & Phone</span>
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {draftContext.patientName
                      ? `${draftContext.patientName} (${draftContext.patientPhone || 'No phone'})`
                      : 'Awaiting confirmation'}
                  </span>
                </div>
              </div>

              {/* Matched Doctor & Clickable Slots Suggestion Box */}
              {topMatchedCandidate && (
                <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      {topMatchedCandidate.doctorName} ({topMatchedCandidate.specialization})
                    </span>
                    <span className="text-xs font-mono font-semibold text-teal-800 tabular-nums">
                      ₹{topMatchedCandidate.consultationFee}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {topMatchedCandidate.clinicName} · {topMatchedCandidate.locality}, {topMatchedCandidate.city}
                  </div>
                  {topMatchedCandidate.availableSlots.length > 0 && (
                    <div className="pt-1 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-slate-600 mr-1">Tap slot:</span>
                      {topMatchedCandidate.availableSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => handleUserUtterance(`Book slot at ${slot}`)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono tabular-nums transition-colors ${
                            draftContext.selectedTimeSlot === slot
                              ? 'bg-teal-700 text-white font-semibold'
                              : 'bg-white border border-slate-300 text-slate-800 hover:border-teal-600'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {canConfirmDirectly && (
                <button
                  type="button"
                  onClick={() => executeAtomicBooking(draftContext, language)}
                  className="w-full py-3 px-4 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Confirm & Reserve Slot Now</span>
                </button>
              )}
            </div>
          )}

          {/* Card 2: Bilingual Conversation Transcript */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 flex-1 flex flex-col justify-between shadow-xs min-h-[280px]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
              <h2 className="text-base font-bold text-slate-900 font-display">
                Conversation Transcript
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {voiceHistory.length} turns
              </span>
            </div>

            <div className="space-y-3 max-h-[270px] overflow-y-auto pr-1">
              {voiceHistory.map((turn) => (
                <div
                  key={turn.id}
                  className={`p-3.5 rounded-2xl text-sm ${
                    turn.role === 'user'
                      ? 'bg-teal-700 text-white ml-6'
                      : 'bg-slate-100 text-slate-900 mr-4'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] opacity-75 mb-1">
                    <span className="font-semibold">
                      {turn.role === 'user' ? 'You (Patient)' : 'Awaaz Assistant'}
                    </span>
                    <span className="font-mono tabular-nums">{turn.timestamp}</span>
                  </div>
                  <p className="leading-relaxed">{turn.text}</p>
                </div>
              ))}
              <div ref={transcriptEndRef} />
            </div>
          </div>
        </section>
      </div>

      {/* SECTION 1.5: HEALTH & WELLNESS SUPER APP SHOWCASE + HEALTH GUIDE PLAN + USER REGISTER/LOGIN HUB (Matching image_5043f269.png) */}
      <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-sky-100/95 via-teal-50/90 to-emerald-100/90 border border-teal-200/80 shadow-lg p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-teal-900/10 pb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-900/10 text-teal-900 text-xs font-extrabold tracking-wider uppercase mb-2">
              <Sparkles className="w-3.5 h-3.5 text-teal-700" />
              <span>All-In-One Health & Wellness Ecosystem</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-900 font-display">
              Health & Wellness{' '}
              <span className="bg-gradient-to-r from-teal-800 via-sky-700 to-emerald-700 bg-clip-text text-transparent">
                SUPER APP
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 mt-1 max-w-2xl">
              {language === 'hi-IN'
                ? 'डॉक्टर अपॉइंटमेंट के साथ-साथ अपना दैनिक हार्ट रेट, नींद, भारतीय डाइट हेल्थ गाइड प्लान और प्राणायाम ट्रैक करें।'
                : 'Complete daily health vitals tracking, bilingual Indian Health Guide & Diet Plans, guided Pranayama breathing, and user account management.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!user ? (
              <>
                <button
                  type="button"
                  onClick={() => openAuthModal('LOGIN')}
                  className="px-4 py-2.5 rounded-2xl bg-white hover:bg-teal-50 text-teal-900 border border-teal-200 text-xs font-bold shadow-2xs transition-all inline-flex items-center gap-1.5 min-h-[42px]"
                >
                  <LogIn className="w-3.5 h-3.5 text-teal-700" />
                  <span>User Login</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('REGISTER')}
                  className="px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-2xs transition-all inline-flex items-center gap-1.5 min-h-[42px]"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>User Register</span>
                </button>
              </>
            ) : (
              <Link
                to="/dashboard"
                className="px-4 py-2.5 rounded-2xl bg-white text-teal-900 border border-teal-200 text-xs font-bold shadow-2xs inline-flex items-center gap-1.5 min-h-[42px]"
              >
                <User className="w-3.5 h-3.5 text-teal-700" />
                <span>{user.name} · My Account</span>
              </Link>
            )}

            <Link
              to="/wellness"
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-teal-700 to-emerald-600 hover:from-teal-800 hover:to-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-all inline-flex items-center gap-2 min-h-[42px]"
            >
              <span>Open Full Super App & Health Guide Plan</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* 4 Signature Glossy Rounded-Square Super App Pillar Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/wellness"
            className="group bg-white/90 hover:bg-white backdrop-blur-md border border-white rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4"
          >
            <div className="flex items-center gap-3.5">
              <HeartVitalsPillarIcon className="w-14 h-14 group-hover:scale-105 transition-transform" />
              <div>
                <span className="text-[10px] font-mono font-bold text-rose-600 uppercase">
                  PILLAR 01 · VITALS
                </span>
                <h3 className="text-base font-extrabold text-slate-900 font-display">
                  Heart & Sleep Tracker
                </h3>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Live 72 BPM ECG waveform, 5,484 daily steps counter, calorie burn, and 88% deep REM sleep ring.
            </p>
            <span className="text-xs font-bold text-rose-600 inline-flex items-center gap-1">
              <span>Track Daily Vitals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          <Link
            to="/wellness"
            className="group bg-gradient-to-br from-[#134E5E] to-[#0D7377] text-white rounded-3xl p-5 shadow-md hover:shadow-lg transition-all flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <StethoscopeConsultPillarIcon className="w-12 h-12 group-hover:scale-105 transition-transform" />
                <div>
                  <span className="text-[10px] font-mono font-bold text-teal-200 uppercase">
                    PILLAR 02 · SCORE
                  </span>
                  <h3 className="text-base font-extrabold text-white font-display">
                    92% Vital Gauge
                  </h3>
                </div>
              </div>
            </div>
            <div className="py-1">
              <RadialWellnessGauge score={92} size={118} />
            </div>
            <span className="text-xs font-bold text-teal-200 inline-flex items-center gap-1">
              <span>View Radial Wellness Score</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          <Link
            to="/wellness"
            className="group bg-white/90 hover:bg-white backdrop-blur-md border border-white rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4"
          >
            <div className="flex items-center gap-3.5">
              <AppleNutritionPillarIcon className="w-14 h-14 group-hover:scale-105 transition-transform" />
              <div>
                <span className="text-[10px] font-mono font-bold text-emerald-700 uppercase">
                  PILLAR 03 · DIET GUIDE
                </span>
                <h3 className="text-base font-extrabold text-slate-900 font-display">
                  Health Guide Plan
                </h3>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Doctor-curated Hindi & English Indian diet charts for Heart/BP, Diabetes, Senior Joint Care, and Immunity.
            </p>
            <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1">
              <span>Open Health Guide Plan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          <Link
            to="/wellness"
            className="group bg-white/90 hover:bg-white backdrop-blur-md border border-white rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4"
          >
            <div className="flex items-center gap-3.5">
              <LotusWellnessPillarIcon className="w-14 h-14 group-hover:scale-105 transition-transform" />
              <div>
                <span className="text-[10px] font-mono font-bold text-sky-700 uppercase">
                  PILLAR 04 · MINDFULNESS
                </span>
                <h3 className="text-base font-extrabold text-slate-900 font-display">
                  Yoga & Breathing
                </h3>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Guided 10:12 Serene Meditation timer, 4-4-4 Anulom Vilom breathing coach, and 5-emoji daily mood tracker.
            </p>
            <span className="text-xs font-bold text-sky-700 inline-flex items-center gap-1">
              <span>Start Guided Pranayama</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        </div>
      </section>

      {/* SECTION 2: Featured Top Doctors & Clinic Discovery Preview (Matching Screenshot 2 Green/Teal Showcase Cards) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-semibold text-teal-700">
              TOP DOCTORS & DEMO CLINICS
            </p>
            <h2 className="text-2xl font-bold text-slate-900 font-display">
              Discover Specialists & Instant Availability
            </h2>
          </div>
          <Link
            to="/clinics"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-900"
          >
            <span>See All Doctors & Schedule Strip</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {clinics.slice(0, 3).map((clinic) => {
            const primaryDoc = clinic.doctors[0];
            return (
              <div
                key={clinic.id}
                className="bg-gradient-to-br from-teal-600 to-emerald-600 text-white rounded-3xl p-6 flex flex-col justify-between shadow-md"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="bg-white text-slate-900 text-xs font-bold px-3 py-1 rounded-full font-mono tabular-nums">
                      ★ 4.8 · DEMO
                    </span>
                    <span className="text-xs text-teal-100 font-medium">
                      {clinic.locality}, {clinic.city}
                    </span>
                  </div>

                  {primaryDoc && (
                    <div className="flex items-center gap-3.5">
                      <DoctorAvatar
                        name={primaryDoc.name}
                        specialization={primaryDoc.specialization}
                        size="lg"
                      />
                      <div>
                        <div className="text-xs text-teal-100 font-medium">
                          {primaryDoc.specialization}
                        </div>
                        <h3 className="text-xl font-bold text-white font-display">
                          {primaryDoc.name}
                        </h3>
                        <div className="text-sm font-mono font-bold text-emerald-100 tabular-nums">
                          ₹{primaryDoc.consultationFee}/session
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Availability Mini Day Strip */}
                  {primaryDoc && (
                    <div className="bg-teal-900/35 border border-white/15 rounded-2xl p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-teal-100">
                        <span>Availability · {primaryDoc.slots.length} slots</span>
                        <span>{clinic.name}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {primaryDoc.slots.slice(0, 4).map((slot) => (
                          <span
                            key={slot.time}
                            className="text-xs font-mono bg-white text-teal-900 font-semibold px-2.5 py-1 rounded-lg tabular-nums"
                          >
                            {slot.time}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-5 mt-5 border-t border-white/20 flex items-center justify-between gap-3">
                  <span className="text-xs text-teal-100 font-mono tabular-nums flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{clinic.contactNumber}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setModalClinic(clinic)}
                    className="px-4 py-2.5 rounded-xl bg-white text-teal-900 text-xs font-bold hover:bg-teal-50 transition-colors min-h-[42px] whitespace-nowrap shadow-xs"
                  >
                    Book Appointment
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: Upcoming Appointments Strip */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900 font-display">
              Your Upcoming Demo Appointments ({confirmedAppointments.length})
            </h2>
            <p className="text-xs text-slate-500">
              Verified bookings stored in the Awaaz database
            </p>
          </div>
          <Link
            to="/dashboard"
            className="text-sm font-semibold text-teal-700 hover:underline"
          >
            Manage in Patient Dashboard →
          </Link>
        </div>

        {confirmedAppointments.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-500">
            No upcoming appointments yet. Use the microphone above to speak and book your first appointment!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {confirmedAppointments.slice(0, 4).map((appt) => (
              <div
                key={appt.id}
                className="p-4 rounded-2xl border border-slate-200 flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    ID: {appt.bookingId} · {appt.bookedVia} · DEMO
                  </div>
                  <div className="text-base font-bold text-slate-900">
                    {appt.doctorName} · {appt.specialization}
                  </div>
                  <div className="text-xs text-slate-600">
                    {appt.clinicName} ({appt.clinicLocality}, {appt.clinicCity})
                  </div>
                  <div className="text-xs font-mono font-semibold text-teal-800 tabular-nums">
                    {appt.appointmentDate} at {appt.appointmentTime} · Patient: {appt.patientName}
                  </div>
                </div>
                <Link
                  to="/dashboard"
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0 min-h-[40px] flex items-center"
                >
                  Details
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {modalClinic && (
        <BookingModal
          clinic={modalClinic}
          onClose={() => setModalClinic(null)}
          onSuccess={(appt) => {
            setLatestBookedAppt(appt);
          }}
        />
      )}
    </div>
  );
}
