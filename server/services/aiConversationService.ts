import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { db, getTomorrowDateStr, getTodayDateStr } from '../config/database.ts';

export interface BookingContext {
  intent?: 'BOOK_APPOINTMENT' | 'SEARCH_CLINICS' | 'CANCEL_APPOINTMENT' | 'EMERGENCY' | 'CLARIFY' | 'GENERAL_GREETING';
  specialization?: string | null;
  location?: string | null;
  date?: string | null; // YYYY-MM-DD
  time_preference?: string | null; // e.g., "06:30 PM", "After 6 PM", "Morning"
  selectedClinicId?: string | null;
  selectedDoctorId?: string | null;
  selectedTimeSlot?: string | null;
  patientName?: string | null;
  patientPhone?: string | null;
  confirmedByUser?: boolean;
}

export interface AIConversationResponse {
  intent: 'BOOK_APPOINTMENT' | 'SEARCH_CLINICS' | 'CANCEL_APPOINTMENT' | 'EMERGENCY' | 'CLARIFY' | 'GENERAL_GREETING';
  specialization: string | null;
  location: string | null;
  date: string | null;
  time_preference: string | null;
  selectedClinicId: string | null;
  selectedDoctorId: string | null;
  selectedTimeSlot: string | null;
  patientName: string | null;
  patientPhone: string | null;
  missing_fields: string[];
  requires_confirmation: boolean;
  ready_to_book: boolean;
  is_emergency: boolean;
  assistant_reply: string;
  engine_mode: 'GEMINI_AI' | 'DETERMINISTIC_FALLBACK';
  matched_candidates?: Array<{
    clinicId: string;
    clinicName: string;
    locality: string;
    city: string;
    doctorId: string;
    doctorName: string;
    specialization: string;
    consultationFee: number;
    availableSlots: string[];
  }>;
}

const EMERGENCY_KEYWORDS = [
  'heart attack',
  'chest pain',
  'unconscious',
  'bleeding heavily',
  'stroke',
  'cant breathe',
  'cannot breathe',
  'breathing problem',
  'accident',
  'suicide',
  'poison',
  'seizure',
  'सीने में तेज दर्द',
  'दिल का दौरा',
  'हार्ट अटैक',
  'सांस नहीं',
  'बेहोश',
  'खून बह रहा',
  'एक्सीडेंट',
  'आपातकालीन',
  'seene mein dard',
  'saans nahi',
  'behosh',
];

export function detectEmergency(text: string): boolean {
  const lower = text.toLowerCase();
  return EMERGENCY_KEYWORDS.some((kw) => lower.includes(kw));
}

function parseSpecializationFromText(text: string): string | null {
  const lower = text.toLowerCase();
  if (
    lower.includes('general') ||
    lower.includes('physician') ||
    lower.includes('fever') ||
    lower.includes('cold') ||
    lower.includes('cough') ||
    lower.includes('bukhar') ||
    lower.includes('बुखार') ||
    lower.includes('खांसी') ||
    lower.includes('जनरल') ||
    lower.includes('फिजिशियन') ||
    lower.includes('सामान्य')
  ) {
    return 'General Physician';
  }
  if (
    lower.includes('child') ||
    lower.includes('pediatric') ||
    lower.includes('baby') ||
    lower.includes('kids') ||
    lower.includes('bacche') ||
    lower.includes('bachche') ||
    lower.includes('बच्चों') ||
    lower.includes('बच्चे') ||
    lower.includes('बाल रोग')
  ) {
    return 'Pediatrician';
  }
  if (
    lower.includes('heart') ||
    lower.includes('cardio') ||
    lower.includes('bp') ||
    lower.includes('blood pressure') ||
    lower.includes('dil ') ||
    lower.includes('हृदय') ||
    lower.includes('दिल') ||
    lower.includes('कार्डियो')
  ) {
    return 'Cardiologist';
  }
  if (
    lower.includes('gynec') ||
    lower.includes('women') ||
    lower.includes('pregnancy') ||
    lower.includes('lady doctor') ||
    lower.includes('mahila') ||
    lower.includes('महिला') ||
    lower.includes('स्त्री') ||
    lower.includes('गायनेकोलॉजिस्ट')
  ) {
    return 'Gynecologist';
  }
  if (
    lower.includes('ortho') ||
    lower.includes('bone') ||
    lower.includes('joint') ||
    lower.includes('knee') ||
    lower.includes('back pain') ||
    lower.includes('haddi') ||
    lower.includes('ghutne') ||
    lower.includes('हड्डी') ||
    lower.includes('घुटने')
  ) {
    return 'Orthopedic';
  }
  return null;
}

function parseLocationFromText(text: string): string | null {
  const lower = text.toLowerCase();
  if (lower.includes('vijay nagar') || lower.includes('vijaynagar') || lower.includes('विजय नगर')) {
    return 'Vijay Nagar, Indore';
  }
  if (lower.includes('palasia') || lower.includes('पलासिया')) {
    return 'Palasia, Indore';
  }
  if (lower.includes('bhawarkua') || lower.includes('bhanwarkuan') || lower.includes('भंवरकुआं')) {
    return 'Bhawarkua, Indore';
  }
  if (lower.includes('rajwada') || lower.includes('राजवाड़ा')) {
    return 'Rajwada, Indore';
  }
  if (
    lower.includes('napier town') ||
    lower.includes('नेपियर टाउन') ||
    lower.includes('civic center') ||
    lower.includes('madhatal')
  ) {
    return 'Napier Town, Jabalpur';
  }
  if (
    lower.includes('wright town') ||
    lower.includes('राइट टाउन') ||
    lower.includes('russell chowk')
  ) {
    return 'Wright Town, Jabalpur';
  }
  if (lower.includes('jabalpur') || lower.includes('जबलपुर')) {
    return 'Napier Town, Jabalpur';
  }
  if (
    lower.includes('lashkar') ||
    lower.includes('लश्कर') ||
    lower.includes('gwalior') ||
    lower.includes('ग्वालियर')
  ) {
    return 'Lashkar, Gwalior';
  }
  if (
    lower.includes('sirmour') ||
    lower.includes('civil lines') ||
    lower.includes('rewa') ||
    lower.includes('रीवा')
  ) {
    return 'Civil Lines, Rewa';
  }
  if (
    lower.includes('makronia') ||
    lower.includes('मकरोनिया') ||
    lower.includes('sagar') ||
    lower.includes('सागर')
  ) {
    return 'Makronia, Sagar';
  }
  if (
    lower.includes('do batti') ||
    lower.includes('ratlam') ||
    lower.includes('रतलाम')
  ) {
    return 'Station Road, Ratlam';
  }
  if (
    lower.includes('dewas') ||
    lower.includes('देवास') ||
    lower.includes('ab road')
  ) {
    return 'AB Road, Dewas';
  }
  if (
    lower.includes('semariya') ||
    lower.includes('satna') ||
    lower.includes('सतना')
  ) {
    return 'Semariya Chowk, Satna';
  }
  if (
    lower.includes('parasia') ||
    lower.includes('chhindwara') ||
    lower.includes('छिंदवाड़ा')
  ) {
    return 'Parasia Road, Chhindwara';
  }
  if (lower.includes('mp nagar') || lower.includes('arera') || lower.includes('bhopal') || lower.includes('भोपाल') || lower.includes('एमपी नगर')) {
    return 'MP Nagar, Bhopal';
  }
  if (lower.includes('freeganj') || lower.includes('ujjain') || lower.includes('उज्जैन') || lower.includes('फ्रीगंज')) {
    return 'Freeganj, Ujjain';
  }
  if (lower.includes('indore') || lower.includes('इंदौर')) {
    return 'Indore';
  }
  return null;
}

function parseDateFromText(text: string): string | null {
  const lower = text.toLowerCase();
  const isoMatch = text.match(/\b(202\d-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];

  if (lower.includes('tomorrow') || lower.includes('kal') || lower.includes('कल')) {
    return getTomorrowDateStr();
  }
  if (lower.includes('today') || lower.includes('aaj') || lower.includes('आज')) {
    return getTodayDateStr();
  }
  if (lower.includes('parso') || lower.includes('परसों') || lower.includes('day after tomorrow')) {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  }
  return null;
}

function parseTimeFromText(text: string): { slot?: string; preference?: string; ambiguousSix?: boolean } {
  const lower = text.toLowerCase();

  if (lower.includes('6:30') || lower.includes('6.30') || lower.includes('saadhe chhah') || lower.includes('साढ़े छह')) {
    return { slot: '06:30 PM', preference: 'Evening (06:30 PM)' };
  }
  if (lower.includes('10:00') || lower.includes('10 am') || lower.includes('10 baje') || lower.includes('दस बजे')) {
    return { slot: '10:00 AM', preference: 'Morning (10:00 AM)' };
  }
  if (lower.includes('10:30')) {
    return { slot: '10:30 AM', preference: 'Morning (10:30 AM)' };
  }
  if (lower.includes('11:00') || lower.includes('11 am') || lower.includes('11 baje') || lower.includes('ग्यारह बजे')) {
    return { slot: '11:00 AM', preference: 'Morning (11:00 AM)' };
  }
  if (lower.includes('11:30')) {
    return { slot: '11:30 AM', preference: 'Morning (11:30 AM)' };
  }
  if (lower.includes('5:00') || lower.includes('5 pm') || lower.includes('5 baje') || lower.includes('पांच बजे')) {
    return { slot: '05:00 PM', preference: 'Evening (05:00 PM)' };
  }
  if (lower.includes('5:30')) {
    return { slot: '05:30 PM', preference: 'Evening (05:30 PM)' };
  }
  if (lower.includes('7:30') || lower.includes('7.30')) {
    return { slot: '07:30 PM', preference: 'Evening (07:30 PM)' };
  }
  if (lower.includes('6 pm') || lower.includes('6:00 pm') || lower.includes('shaam 6') || lower.includes('शाम 6')) {
    return { slot: '06:30 PM', preference: 'After 6:00 PM (Evening)' };
  }
  if (lower.includes('6 am') || lower.includes('6:00 am') || lower.includes('subah 6') || lower.includes('सुबह 6')) {
    return { slot: '10:00 AM', preference: 'Morning (Earliest Available 10:00 AM)' };
  }

  // Check if user said "shaam 6 baje ke baad" or "after 6 pm" or "evening"
  if (
    (lower.includes('shaam') || lower.includes('शाम') || lower.includes('evening') || lower.includes('pm') || lower.includes('baad') || lower.includes('after')) &&
    (lower.includes('6') || lower.includes('chhah') || lower.includes('छह') || lower.includes('evening') || lower.includes('shaam') || lower.includes('शाम'))
  ) {
    return { slot: '06:30 PM', preference: 'After 6:00 PM (Evening)' };
  }

  if (lower.includes('morning') || lower.includes('subah') || lower.includes('सुबह')) {
    return { slot: '10:00 AM', preference: 'Morning' };
  }

  // Check ambiguous "at six" or "6 baje" without AM/PM or shaam/subah
  if (
    /\b(at six|at 6|6 baje|छह बजे)\b/i.test(lower) &&
    !lower.includes('am') &&
    !lower.includes('pm') &&
    !lower.includes('shaam') &&
    !lower.includes('subah') &&
    !lower.includes('शाम') &&
    !lower.includes('सुबह')
  ) {
    return { ambiguousSix: true };
  }

  return {};
}

const RESERVED_NON_NAME_WORDS = [
  'namaste',
  'hello',
  'hi',
  'awaaz',
  'appointment',
  'book',
  'doctor',
  'general',
  'physician',
  'pediatrician',
  'cardiologist',
  'gynecologist',
  'orthopedic',
  'vijay',
  'nagar',
  'indore',
  'palasia',
  'bhopal',
  'ujjain',
  'freeganj',
  'bhawarkua',
  'rajwada',
  'jabalpur',
  'napier',
  'wright',
  'town',
  'gwalior',
  'lashkar',
  'rewa',
  'sagar',
  'makronia',
  'ratlam',
  'dewas',
  'satna',
  'chhindwara',
  'parasia',
  'yes',
  'haan',
  'confirm',
  'cancel',
  'morning',
  'evening',
  'shaam',
  'subah',
  'kal',
  'aaj',
  'tomorrow',
  'today',
];

function parsePatientInfo(text: string, expectingPatientDetails: boolean): { name?: string; phone?: string } {
  const result: { name?: string; phone?: string } = {};

  // Match a 10-digit Indian mobile number (even if spoken with spaces or hyphens like "98260 12345")
  const digitMatches = text.match(/(?:\+91[\s-]?)?([6-9]\d{4}[\s-]?\d{5}|\d{5}[\s-]?\d{5}|\d{10})/);
  if (digitMatches && digitMatches[1]) {
    result.phone = digitMatches[1].replace(/\D/g, '').slice(-10);
  } else {
    const allDigits = text.replace(/\D/g, '');
    if (allDigits.length >= 10) {
      result.phone = allDigits.slice(-10);
    }
  }

  // Explicit patterns like "My name is X", "Mera naam X hai", or "Name: X"
  const namePatterns = [
    /(?:my name is|i am|mera naam|मेरा नाम)\s+([a-zA-Z\u0900-\u097F\s]{2,35}?)(?:\s+hai|\s+है|\s+and|\s+aur|\s+और|\s+phone|\s+number|\s+mobile|,|\.|\d|$)/i,
    /name\s*[:-]?\s*([a-zA-Z\u0900-\u097F\s]{2,30}?)(?:,|\s+phone|\s+mobile|\s+number|\s+\d|$)/i,
  ];
  for (const pattern of namePatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const cleaned = match[1].trim();
      if (cleaned.length >= 2) {
        result.name = cleaned;
        return result;
      }
    }
  }

  // If the user is providing a 10-digit phone number or we are at the patient details step,
  // extract any natural name spoken alongside the number (e.g. "Ramesh Verma 9826012345")
  if (result.phone || expectingPatientDetails) {
    const withoutDigitsAndCommonFiller = text
      .replace(/(?:\+91)?[\d\s-]{8,15}/g, ' ')
      .replace(
        /\b(haan|yes|ji|book|kar|do|kardo|dijiye|mera|naam|my|name|is|and|aur|mobile|phone|number|contact|hai|confirm|please|कृपया|मेरा|नाम|और|मोबाइल|नंबर|है|हाँ|जी|बुक|कर|दो)\b/gi,
        ' '
      )
      .replace(/[,.:;-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (withoutDigitsAndCommonFiller.length >= 2 && withoutDigitsAndCommonFiller.length <= 35) {
      const words = withoutDigitsAndCommonFiller.toLowerCase().split(' ');
      const hasReserved = words.some((w) => RESERVED_NON_NAME_WORDS.includes(w));
      if (!hasReserved) {
        result.name = withoutDigitsAndCommonFiller;
      }
    }
  }

  return result;
}

function isAffirmativeConfirmation(text: string): boolean {
  const lower = text.toLowerCase().trim();
  const terms = [
    'yes',
    'haan',
    'ha ',
    'hanji',
    'ji haan',
    'book kar do',
    'book kardo',
    'confirm',
    'sure',
    'theek hai book',
    'kar dijiye',
    'हां',
    'हाँ',
    'जी हाँ',
    'बुक कर दो',
    'बुक कर दीजिए',
    'कन्फर्म',
  ];
  return terms.some((t) => lower.includes(t) || lower === 'ha');
}

function isCancelIntent(text: string): boolean {
  const lower = text.toLowerCase().trim();
  return (
    lower.includes('cancel') ||
    lower.includes('mat karo') ||
    lower.includes('stop') ||
    lower.includes('रद्द') ||
    lower.includes('कैंसल')
  );
}

export async function findMatchingDoctorsWithSlots(
  specialization: string | null,
  location: string | null,
  date: string
) {
  const locPart = location ? location.split(',')[0].trim() : undefined;
  let doctors = await db.getDoctors({
    specialization: specialization || undefined,
    location: locPart,
  });

  if (doctors.length === 0 && specialization) {
    doctors = await db.getDoctors({ specialization });
  }
  if (doctors.length === 0 && locPart) {
    doctors = await db.getDoctors({ location: locPart });
  }
  if (doctors.length === 0) {
    doctors = await db.getDoctors();
  }

  const results = [];
  for (const doc of doctors) {
    const slots = await db.getAvailableSlots(doc.id, date);
    const availableSlots = slots.filter((s) => s.isAvailable).map((s) => s.time);
    results.push({
      clinicId: doc.clinicId,
      clinicName: doc.clinicName,
      locality: doc.clinicLocality,
      city: doc.clinicCity,
      doctorId: doc.id,
      doctorName: doc.name,
      specialization: doc.specialization,
      consultationFee: doc.consultationFee,
      availableSlots,
    });
  }
  return results;
}

export async function processConversationTurn(params: {
  message: string;
  language: 'hi-IN' | 'en-IN';
  context: BookingContext;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
}): Promise<AIConversationResponse> {
  const { message, language, context, history = [] } = params;

  // 1. Emergency Triage Check (Strict medical safety guard)
  if (detectEmergency(message)) {
    const reply =
      language === 'hi-IN'
        ? 'यह एक चिकित्सा आपातकालीन (Medical Emergency) स्थिति लग रही है। कृपया तुरंत 108 या 112 पर एम्बुलेंस कॉल करें या नजदीकी अस्पताल के इमरजेंसी वार्ड में जाएं। आवाज़ केवल सामान्य अपॉइंटमेंट बुकिंग के लिए है।'
        : 'This sounds like a potential medical emergency. Please call emergency services at 108 or 112 immediately, or visit the nearest hospital emergency room. Awaaz is for routine appointment booking only.';

    return {
      intent: 'EMERGENCY',
      specialization: null,
      location: null,
      date: null,
      time_preference: null,
      selectedClinicId: null,
      selectedDoctorId: null,
      selectedTimeSlot: null,
      patientName: null,
      patientPhone: null,
      missing_fields: [],
      requires_confirmation: false,
      ready_to_book: false,
      is_emergency: true,
      assistant_reply: reply,
      engine_mode: 'DETERMINISTIC_FALLBACK',
    };
  }

  // 2. Cancel check
  if (isCancelIntent(message)) {
    const reply =
      language === 'hi-IN'
        ? 'ठीक है, मैंने वर्तमान अपॉइंटमेंट बुकिंग प्रक्रिया रद्द कर दी है। जब आप चाहें, नया अपॉइंटमेंट बुक करने के लिए बोल सकते हैं।'
        : 'Okay, I have cancelled the current booking request. Feel free to speak whenever you want to start a new appointment booking.';
    return {
      intent: 'CANCEL_APPOINTMENT',
      specialization: null,
      location: null,
      date: null,
      time_preference: null,
      selectedClinicId: null,
      selectedDoctorId: null,
      selectedTimeSlot: null,
      patientName: null,
      patientPhone: null,
      missing_fields: [],
      requires_confirmation: false,
      ready_to_book: false,
      is_emergency: false,
      assistant_reply: reply,
      engine_mode: 'DETERMINISTIC_FALLBACK',
    };
  }

  // 3. Extract deterministic signals from current message & merge with context
  const parsedSpec = parseSpecializationFromText(message);
  const parsedLoc = parseLocationFromText(message);
  const parsedDate = parseDateFromText(message);
  const parsedTime = parseTimeFromText(message);

  const alreadyHasSlotSelection = Boolean(
    (parsedSpec || context.specialization) &&
      (parsedLoc || context.location) &&
      (parsedTime.slot || context.selectedTimeSlot)
  );
  const parsedPatient = parsePatientInfo(message, alreadyHasSlotSelection);

  // Ambiguous time check ("Book appointment at six" -> "Do you mean 6 AM or 6 PM?")
  if (parsedTime.ambiguousSix) {
    const reply =
      language === 'hi-IN'
        ? 'क्या आपका मतलब सुबह 6 बजे (6 AM) से है या शाम 6 बजे (6 PM) के बाद?'
        : 'Do you mean 6 AM in the morning or after 6 PM in the evening?';
    return {
      intent: 'CLARIFY',
      specialization: context.specialization || parsedSpec || null,
      location: context.location || parsedLoc || null,
      date: context.date || parsedDate || getTomorrowDateStr(),
      time_preference: null,
      selectedClinicId: context.selectedClinicId || null,
      selectedDoctorId: context.selectedDoctorId || null,
      selectedTimeSlot: null,
      patientName: context.patientName || null,
      patientPhone: context.patientPhone || null,
      missing_fields: ['time_preference'],
      requires_confirmation: false,
      ready_to_book: false,
      is_emergency: false,
      assistant_reply: reply,
      engine_mode: 'DETERMINISTIC_FALLBACK',
    };
  }

  const merged: BookingContext = {
    intent: 'BOOK_APPOINTMENT',
    specialization: parsedSpec || context.specialization || null,
    location: parsedLoc || context.location || null,
    date: parsedDate || context.date || getTomorrowDateStr(),
    time_preference: parsedTime.preference || context.time_preference || null,
    selectedTimeSlot: parsedTime.slot || context.selectedTimeSlot || null,
    selectedClinicId: context.selectedClinicId || null,
    selectedDoctorId: context.selectedDoctorId || null,
    patientName: parsedPatient.name || context.patientName || null,
    patientPhone: parsedPatient.phone || context.patientPhone || null,
  };

  // Find candidate clinics/doctors from DB
  const candidates = await findMatchingDoctorsWithSlots(
    merged.specialization || null,
    merged.location || null,
    merged.date || getTomorrowDateStr()
  );

  if (candidates.length > 0 && (merged.specialization || merged.location)) {
    const top = candidates[0];
    merged.selectedClinicId = top.clinicId;
    merged.selectedDoctorId = top.doctorId;
    if (merged.selectedTimeSlot && top.availableSlots.length > 0 && !top.availableSlots.includes(merged.selectedTimeSlot)) {
      merged.selectedTimeSlot = top.availableSlots[0];
    }
  }

  // Try Gemini API with low-latency thinking level and a 4.5s timeout safeguard
  const apiKey = process.env.GEMINI_API_KEY;
  const hasValidKey = Boolean(apiKey && apiKey.trim() !== '' && apiKey !== 'MY_GEMINI_API_KEY');

  if (hasValidKey) {
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const recentTranscript = history
        .slice(-5)
        .map((h) => `${h.role.toUpperCase()}: ${h.text}`)
        .join('\n');

      const systemPrompt = `You are Awaaz, a compassionate, voice-first Indian healthcare appointment booking assistant.
Your role is strictly to help patients find demo clinics and book doctor appointments in Hindi, English, or Hinglish.
NEVER diagnose illnesses or prescribe medicine.
Today's date is ${getTodayDateStr()} and tomorrow's date is ${getTomorrowDateStr()}.

Recent conversation history:
${recentTranscript || '(Start of conversation)'}

Current booking state accumulated so far:
${JSON.stringify(merged, null, 2)}

Matching demo clinics and doctors in our database for this query:
${JSON.stringify(candidates.slice(0, 3), null, 2)}

Follow this exact conversational progression:
1. If 'specialization' is missing, politely ask which doctor specialization they need (e.g., General Physician, Pediatrician, Cardiologist, Gynecologist, Orthopedic).
2. If 'location' is missing, ask which area/locality and city they are looking for (e.g., Vijay Nagar Indore, Palasia Indore, MP Nagar Bhopal, Freeganj Ujjain).
3. If 'time_preference' or 'selectedTimeSlot' is missing, mention the matching doctor and clinic found in their area and ask what time they prefer (or offer available slots like 10:00 AM, 05:00 PM, 06:30 PM).
4. Once specialization, location, and time slot are known, if the user hasn't provided 'patientName' and 'patientPhone' (10-digit mobile number), ask them to confirm their name and 10-digit contact number to complete the reservation.
5. Set 'ready_to_book' to true ONLY when specialization, location, selectedTimeSlot, patientName, and patientPhone (10 digits) are all present.
Note: Never claim the appointment is already booked in 'assistant_reply' when 'ready_to_book' is true—say you are reserving the slot now, because the backend database will verify and confirm the booking atomically.
Respond in natural, warm ${language === 'hi-IN' ? 'Hindi or Hinglish (easy to understand when spoken aloud)' : 'Indian English'}. Keep spoken responses concise (1-2 sentences).`;

      const geminiPromise = ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `User said: "${message}"`,
        config: {
          systemInstruction: systemPrompt,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              intent: {
                type: Type.STRING,
                description: 'BOOK_APPOINTMENT, SEARCH_CLINICS, CANCEL_APPOINTMENT, CLARIFY, or GENERAL_GREETING',
              },
              specialization: { type: Type.STRING, nullable: true },
              location: { type: Type.STRING, nullable: true },
              date: { type: Type.STRING, nullable: true },
              time_preference: { type: Type.STRING, nullable: true },
              selectedTimeSlot: { type: Type.STRING, nullable: true },
              patientName: { type: Type.STRING, nullable: true },
              patientPhone: { type: Type.STRING, nullable: true },
              missing_fields: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              requires_confirmation: { type: Type.BOOLEAN },
              ready_to_book: { type: Type.BOOLEAN },
              assistant_reply: { type: Type.STRING },
            },
          },
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini request timed out after 4500ms')), 4500)
      );

      const response = await Promise.race([geminiPromise, timeoutPromise]);
      const parsedJson = JSON.parse((response.text ?? '{}').trim());

      const finalSpec = parsedJson.specialization || merged.specialization || null;
      const finalLoc = parsedJson.location || merged.location || null;
      const finalDate = parsedJson.date || merged.date || getTomorrowDateStr();
      const finalSlot = parsedJson.selectedTimeSlot || merged.selectedTimeSlot || null;
      const finalName = parsedJson.patientName || merged.patientName || null;
      const finalPhone = parsedJson.patientPhone
        ? String(parsedJson.patientPhone).replace(/\D/g, '').slice(-10)
        : merged.patientPhone || null;

      const updatedCandidates = await findMatchingDoctorsWithSlots(finalSpec, finalLoc, finalDate);
      const topCandidate = updatedCandidates[0] || candidates[0];

      // Ensure selected slot is actually a valid available slot for the top doctor
      let verifiedSlot = finalSlot;
      if (verifiedSlot && topCandidate && topCandidate.availableSlots.length > 0) {
        const matchSlot = topCandidate.availableSlots.find(
          (s) => s.toLowerCase() === verifiedSlot!.toLowerCase()
        );
        verifiedSlot = matchSlot || topCandidate.availableSlots[0];
      }

      const missing: string[] = [];
      if (!finalSpec) missing.push('specialization');
      if (!finalLoc) missing.push('location');
      if (!verifiedSlot) missing.push('selectedTimeSlot');
      if (!finalName) missing.push('patientName');
      if (!finalPhone || finalPhone.length !== 10) missing.push('patientPhone');

      const isReady = missing.length === 0 && Boolean(topCandidate);

      return {
        intent: (parsedJson.intent as AIConversationResponse['intent']) || 'BOOK_APPOINTMENT',
        specialization: finalSpec,
        location: finalLoc,
        date: finalDate,
        time_preference: parsedJson.time_preference || merged.time_preference || verifiedSlot,
        selectedClinicId: topCandidate?.clinicId || null,
        selectedDoctorId: topCandidate?.doctorId || null,
        selectedTimeSlot: verifiedSlot,
        patientName: finalName,
        patientPhone: finalPhone && finalPhone.length === 10 ? finalPhone : null,
        missing_fields: missing,
        requires_confirmation: missing.length <= 2 && !isReady,
        ready_to_book: isReady,
        is_emergency: false,
        assistant_reply:
          parsedJson.assistant_reply ||
          'Namaste! Please tell me which doctor specialization and locality you prefer.',
        engine_mode: 'GEMINI_AI',
        matched_candidates: updatedCandidates,
      };
    } catch (err) {
      console.warn('Gemini API call timed out or failed, using deterministic engine:', err);
    }
  }

  // 4. Deterministic Fallback Conversation Engine (Instant & works without Gemini API key)
  return buildDeterministicResponse(message, language, merged, candidates);
}

function buildDeterministicResponse(
  message: string,
  language: 'hi-IN' | 'en-IN',
  merged: BookingContext,
  candidates: Awaited<ReturnType<typeof findMatchingDoctorsWithSlots>>
): AIConversationResponse {
  const topCandidate = candidates[0];

  // Validate selectedTimeSlot against topCandidate's available slots
  let verifiedSlot = merged.selectedTimeSlot || null;
  if (verifiedSlot && topCandidate && topCandidate.availableSlots.length > 0) {
    const exact = topCandidate.availableSlots.find(
      (s) => s.toLowerCase() === verifiedSlot!.toLowerCase()
    );
    verifiedSlot = exact || topCandidate.availableSlots[0];
  }

  const missing: string[] = [];
  if (!merged.specialization) missing.push('specialization');
  if (!merged.location) missing.push('location');
  if (!verifiedSlot) missing.push('selectedTimeSlot');
  if (!merged.patientName) missing.push('patientName');
  if (!merged.patientPhone || merged.patientPhone.length !== 10) missing.push('patientPhone');

  let reply = '';
  let requiresConfirmation = false;
  let readyToBook = false;

  if (!merged.specialization) {
    reply =
      language === 'hi-IN'
        ? 'नमस्ते! बिल्कुल, मैं आपका अपॉइंटमेंट बुक करने में मदद करूंगा। आपको किस डॉक्टर से मिलना है? जनरल फिजिशियन (General Physician) या कोई स्पेशलिस्ट जैसे बच्चों के डॉक्टर, कार्डियोलॉजिस्ट, या हड्डी रोग विशेषज्ञ?'
        : 'Namaste! I would be glad to help book your doctor appointment. Which specialist do you need to see—a General Physician, Pediatrician, Cardiologist, Gynecologist, or Orthopedic?';
  } else if (!merged.location) {
    reply =
      language === 'hi-IN'
        ? `ठीक है, ${merged.specialization} के लिए। आप किस एरिया या शहर में क्लिनिक ढूंढ रहे हैं? (जैसे विजय नगर इंदौर, पलासिया, भोपाल या उज्जैन)`
        : `Got it, looking for a ${merged.specialization}. Which locality or city are you searching in? (For example: Vijay Nagar Indore, Palasia, Bhopal, or Ujjain)`;
  } else if (!verifiedSlot) {
    const clinicName = topCandidate?.clinicName || 'Arogya Jan Seva Clinic';
    const docName = topCandidate?.doctorName || 'Dr. Rajeshwar Sharma';
    const slotsText = topCandidate?.availableSlots.slice(0, 3).join(', ') || '10:00 AM, 05:00 PM, 06:30 PM';
    reply =
      language === 'hi-IN'
        ? `मुझे ${merged.location} में ${clinicName} (${docName}) मिला है। यहाँ ${slotsText} के स्लॉट उपलब्ध हैं। आप किस समय जाना चाहेंगे?`
        : `I found ${clinicName} with ${docName} in ${merged.location}. Available slots include ${slotsText}. What time works best for you?`;
  } else if (!merged.patientName || !merged.patientPhone || merged.patientPhone.length !== 10) {
    requiresConfirmation = true;
    const clinicName = topCandidate?.clinicName || 'Arogya Jan Seva Clinic';
    const docName = topCandidate?.doctorName || 'Dr. Rajeshwar Sharma';
    if (!merged.patientName && merged.patientPhone) {
      reply =
        language === 'hi-IN'
          ? `धन्यवाद, मैंने आपका मोबाइल नंबर ${merged.patientPhone} नोट कर लिया है। कृपया मरीज का पूरा नाम भी बताएं।`
          : `Thank you, I have noted your mobile number ${merged.patientPhone}. Please tell me the patient's full name to complete the booking.`;
    } else if (merged.patientName && (!merged.patientPhone || merged.patientPhone.length !== 10)) {
      reply =
        language === 'hi-IN'
          ? `धन्यवाद ${merged.patientName} जी। कृपया अपना 10 अंकों का मोबाइल नंबर बताएं ताकि हम बुकिंग कन्फर्म कर सकें।`
          : `Thank you, ${merged.patientName}. Please tell me your 10-digit mobile number to confirm the booking.`;
    } else if (isAffirmativeConfirmation(message)) {
      reply =
        language === 'hi-IN'
          ? 'अपॉइंटमेंट कन्फर्म करने से पहले कृपया अपना नाम और 10 अंकों का मोबाइल नंबर बताएं। (जैसे: रमेश वर्मा 9826012345)'
          : 'Please confirm your full name and 10-digit contact number before we complete your booking. (For example: Ramesh Verma 9826012345)';
    } else {
      reply =
        language === 'hi-IN'
          ? `${clinicName} में ${docName} के साथ ${verifiedSlot} का स्लॉट उपलब्ध है। क्या आप इसे बुक करना चाहेंगे? कृपया अपना नाम और 10 अंकों का मोबाइल नंबर बताएं।`
          : `A ${verifiedSlot} slot with ${docName} at ${clinicName} is available. Would you like to book it? Please share your name and 10-digit phone number to confirm.`;
    }
  } else {
    readyToBook = true;
    requiresConfirmation = false;
    reply =
      language === 'hi-IN'
        ? `धन्यवाद ${merged.patientName} जी। मैं ${topCandidate?.clinicName || 'क्लिनिक'} में ${verifiedSlot} का स्लॉट अभी बुक कर रहा हूँ...`
        : `Thank you, ${merged.patientName}. Reserving your ${verifiedSlot} appointment slot at ${topCandidate?.clinicName || 'the clinic'} now...`;
  }

  return {
    intent: 'BOOK_APPOINTMENT',
    specialization: merged.specialization || null,
    location: merged.location || null,
    date: merged.date || getTomorrowDateStr(),
    time_preference: merged.time_preference || verifiedSlot || null,
    selectedClinicId: topCandidate?.clinicId || null,
    selectedDoctorId: topCandidate?.doctorId || null,
    selectedTimeSlot: verifiedSlot,
    patientName: merged.patientName || null,
    patientPhone: merged.patientPhone || null,
    missing_fields: missing,
    requires_confirmation: requiresConfirmation,
    ready_to_book: readyToBook,
    is_emergency: false,
    assistant_reply: reply,
    engine_mode: 'DETERMINISTIC_FALLBACK',
    matched_candidates: candidates,
  };
}
