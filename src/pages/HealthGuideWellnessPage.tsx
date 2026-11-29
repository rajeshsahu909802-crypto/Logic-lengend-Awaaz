import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Droplets,
  Flame,
  Moon,
  Volume2,
  VolumeX,
  CheckCircle2,
  Play,
  Pause,
  Sparkles,
  Calendar,
  ArrowRight,
  UserPlus,
  LogIn,
  LogOut,
  Plus,
  Stethoscope,
  ShieldCheck,
  Clock,
  Utensils,
  Sun,
  Wind,
} from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext.tsx';
import { speechSynthesizer } from '../voice/speechProviders.ts';
import { DoctorAvatar } from '../components/DoctorAvatar.tsx';
import { BookingModal } from '../components/BookingModal.tsx';
import { ClinicInfo } from '../services/api.ts';
import {
  HeartVitalsPillarIcon,
  StethoscopeConsultPillarIcon,
  AppleNutritionPillarIcon,
  LotusWellnessPillarIcon,
  RadialWellnessGauge,
} from '../components/SuperAppPillarIcons.tsx';

interface HealthGuidePlan {
  id: string;
  titleEn: string;
  titleHi: string;
  subtitleEn: string;
  subtitleHi: string;
  targetSpecialization: string;
  badgeColor: string;
  dailyTargets: {
    steps: string;
    waterGlasses: number;
    sleepHours: string;
    pranayamaMins: number;
  };
  voiceSummaryEn: string;
  voiceSummaryHi: string;
  schedule: Array<{
    id: string;
    time: string;
    periodEn: string;
    periodHi: string;
    titleEn: string;
    titleHi: string;
    detailsEn: string;
    detailsHi: string;
    calories: string;
  }>;
  clinicalTipsEn: string[];
  clinicalTipsHi: string[];
}

const HEALTH_GUIDE_PLANS: HealthGuidePlan[] = [
  {
    id: 'heart-bp',
    titleEn: 'Heart & Blood Pressure Care Plan',
    titleHi: 'हृदय और बीपी सुरक्षा स्वास्थ्य योजना',
    subtitleEn: 'Low-sodium Indian DASH diet, morning walk & cardiac rhythm balance',
    subtitleHi: 'कम नमक वाला भारतीय आहार, सुबह की सैर और हृदय स्वास्थ्य संतुलन',
    targetSpecialization: 'Cardiologist',
    badgeColor: 'from-rose-500 to-pink-600',
    dailyTargets: {
      steps: '6,500 steps',
      waterGlasses: 8,
      sleepHours: '7.5 hrs',
      pranayamaMins: 15,
    },
    voiceSummaryEn:
      'Heart and Blood Pressure Care Plan: Start your morning with warm water and 5 soaked almonds. Keep daily salt intake below 4 grams, walk briskly for 30 minutes, and practice 15 minutes of Anulom Vilom breathing.',
    voiceSummaryHi:
      'हृदय और बीपी सुरक्षा योजना: सुबह गुनगुने पानी और 5 भीगे बादाम से शुरुआत करें। भोजन में नमक कम रखें, 30 मिनट तेज़ पैदल चलें और 15 मिनट अनुलोम-विलोम प्राणायाम करें।',
    schedule: [
      {
        id: 'hb-1',
        time: '06:45 AM',
        periodEn: 'Early Morning',
        periodHi: 'सुबह जल्दी',
        titleEn: 'Warm Lemon Water + 5 Soaked Almonds & 2 Walnuts',
        titleHi: 'गुनगुना पानी + 5 भीगे बादाम और 2 अखरोट',
        detailsEn: 'Rich in Omega-3 to support healthy cholesterol & arterial elasticity',
        detailsHi: 'ओमेगा-3 से भरपूर, कोलेस्ट्रॉल और धमनियों को स्वस्थ रखता है',
        calories: '110 kcal',
      },
      {
        id: 'hb-2',
        time: '08:30 AM',
        periodEn: 'Breakfast',
        periodHi: 'नाश्ता',
        titleEn: 'Vegetable Oats Daliya or Moong Dal Chilla with Mint Chutney',
        titleHi: 'वेजिटेबल ओट्स दलिया या मूंग दाल चीला (पुदीना चटनी के साथ)',
        detailsEn: 'High soluble fiber keeps systolic BP and lipid profile stable',
        detailsHi: 'उच्च फाइबर बीपी और कोलेस्ट्रॉल को नियंत्रित रखने में सहायक',
        calories: '290 kcal',
      },
      {
        id: 'hb-3',
        time: '01:15 PM',
        periodEn: 'Lunch',
        periodHi: 'दोपहर का भोजन',
        titleEn: '2 Multigrain Rotis, Lauki/Palak Dal, Cucumber Salad & Low-Salt Curd',
        titleHi: '2 मल्टीग्रेन रोटी, लौकी/पालक दाल, खीरा सलाद और कम नमक दही',
        detailsEn: 'Potassium-rich greens naturally counter sodium retention',
        detailsHi: 'पोटैशियम युक्त हरी सब्जियां ब्लड प्रेशर संतुलित रखती हैं',
        calories: '420 kcal',
      },
      {
        id: 'hb-4',
        time: '05:30 PM',
        periodEn: 'Evening Routine',
        periodHi: 'शाम की दिनचर्या',
        titleEn: '30-Min Brisk Walk + Roasted Makhana & Tulsi Green Tea',
        titleHi: '30 मिनट पैदल सैर + भुने मखाने और तुलसी ग्रीन टी',
        detailsEn: 'Avoid fried samosas/namkeen and heavy evening caffeine',
        detailsHi: 'तले हुए समोसे/नमकीन और अधिक चाय-कॉफी से बचें',
        calories: '120 kcal',
      },
      {
        id: 'hb-5',
        time: '08:00 PM',
        periodEn: 'Light Dinner',
        periodHi: 'रात्रि भोजन',
        titleEn: 'Bajra/Jowar Khichdi with Steamed Seasonal Vegetables',
        titleHi: 'बाजरा/ज्वार खिचड़ी और भाप में पकी मौसमी सब्जियां',
        detailsEn: 'Finish dinner 2 hours before sleep for optimal nocturnal BP dip',
        detailsHi: 'अच्छी नींद और सामान्य बीपी के लिए सोने से 2 घंटे पहले भोजन करें',
        calories: '330 kcal',
      },
    ],
    clinicalTipsEn: [
      'Check blood pressure twice weekly in a quiet seated posture.',
      'Avoid table salt shakers, papad, and high-sodium pickles.',
      'Never skip prescribed BP or cardiac tablets even when feeling normal.',
    ],
    clinicalTipsHi: [
      'सप्ताह में दो बार शांत बैठकर अपना ब्लड प्रेशर अवश्य जांचें।',
      'ऊपर से नमक, पापड़ और अधिक नमक वाले अचार से परहेज करें।',
      'डॉक्टर द्वारा दी गई बीपी की दवा बिना पूछे कभी बंद न करें।',
    ],
  },
  {
    id: 'diabetes-sugar',
    titleEn: 'Diabetes & Blood Sugar Control Plan',
    titleHi: 'मधुमेह (डायबिटीज) और शुगर नियंत्रण योजना',
    subtitleEn: 'Low glycemic index Indian meals, fenugreek water & post-meal walk guide',
    subtitleHi: 'लो-ग्लाइसेमिक भारतीय आहार, मेथी दाना पानी और भोजन के बाद वॉक गाइड',
    targetSpecialization: 'General Physician',
    badgeColor: 'from-emerald-500 to-teal-700',
    dailyTargets: {
      steps: '8,000 steps',
      waterGlasses: 9,
      sleepHours: '7.5 hrs',
      pranayamaMins: 15,
    },
    voiceSummaryEn:
      'Diabetes and Blood Sugar Control Plan: Drink soaked methi seeds water in the morning, eat high-protein sprouts and multigrain rotis in small frequent meals, and take a 15-minute walk after lunch and dinner.',
    voiceSummaryHi:
      'मधुमेह और शुगर नियंत्रण योजना: सुबह भीगे मेथी दाने का पानी पिएं, अंकुरित अनाज और मल्टीग्रेन रोटी लें, तथा दोपहर और रात के खाने के बाद 15 मिनट ज़रूर टहलें।',
    schedule: [
      {
        id: 'db-1',
        time: '06:30 AM',
        periodEn: 'Early Morning',
        periodHi: 'सुबह खाली पेट',
        titleEn: 'Overnight Soaked Methi (Fenugreek) Water + Cinnamon Pinch',
        titleHi: 'रात भर भीगे मेथी दाने का पानी + एक चुटकी दालचीनी',
        detailsEn: 'Improves fasting insulin sensitivity naturally',
        detailsHi: 'फास्टिंग ब्लड शुगर और इंसुलिन संवेदनशीलता सुधारने में मददगार',
        calories: '25 kcal',
      },
      {
        id: 'db-2',
        time: '08:30 AM',
        periodEn: 'Breakfast',
        periodHi: 'नाश्ता',
        titleEn: 'Steamed Sprouted Moong Bowl + Besan Paneer Chilla',
        titleHi: 'अंकुरित मूंग सलाद + बेसन पनीर चीला',
        detailsEn: 'Zero refined sugar & high protein prevents morning glucose spike',
        detailsHi: 'उच्च प्रोटीन नाश्ता सुबह शुगर बढ़ने से रोकता है',
        calories: '310 kcal',
      },
      {
        id: 'db-3',
        time: '01:00 PM',
        periodEn: 'Lunch',
        periodHi: 'दोपहर का भोजन',
        titleEn: 'Start with Karela/Cucumber Salad + 2 Barley-Chana Rotis &Methi Dal',
        titleHi: 'खीरा सलाद + 2 जौ-चना मिस्सी रोटी, मेथी दाल और हरी सब्जी',
        detailsEn: 'Eating fiber salad first slows carbohydrate absorption by 30%',
        detailsHi: 'भोजन से पहले सलाद खाने से शुगर धीरे-धीरे बढ़ती है',
        calories: '410 kcal',
      },
      {
        id: 'db-4',
        time: '05:00 PM',
        periodEn: 'Evening Snack',
        periodHi: 'शाम का नाश्ता',
        titleEn: 'Roasted Chana + Unsweetened Buttermilk (Chaas) with Jeera',
        titleHi: 'भुना चना + बिना चीनी की जीरा छाछ',
        detailsEn: 'Prevents evening hypoglycemia and unhealthy biscuit cravings',
        detailsHi: 'शाम की भूख और बिस्किट/मिठाई की इच्छा को शांत करता है',
        calories: '140 kcal',
      },
      {
        id: 'db-5',
        time: '08:00 PM',
        periodEn: 'Dinner + Walk',
        periodHi: 'रात्रि भोजन + वॉक',
        titleEn: '1 Multigrain Roti, Palak Paneer/Tofu & 15-Min Post-Dinner Walk',
        titleHi: '1 मल्टीग्रेन रोटी, पालक पनीर/सब्जी और खाने के बाद 15 मिनट की सैर',
        detailsEn: 'A 15-min gentle walk after dinner significantly lowers HbA1c',
        detailsHi: 'रात्रि भोजन के बाद 15 मिनट टहलने से शुगर नियंत्रित रहती है',
        calories: '340 kcal',
      },
    ],
    clinicalTipsEn: [
      'Inspect your feet daily and wear comfortable cushioned footwear.',
      'Replace white rice and maida with millets (Jowar, Bajra, Ragi).',
      'Monitor fasting and 2-hour post-meal blood glucose regularly.',
    ],
    clinicalTipsHi: [
      'प्रतिदिन अपने पैरों की जांच करें और आरामदायक जूते-चप्पल पहनें।',
      'सफेद चावल और मैदे की जगह ज्वार, बाजरा और रागी को शामिल करें।',
      'खाली पेट और खाने के 2 घंटे बाद की शुगर नियमित रूप से जांचें।',
    ],
  },
  {
    id: 'senior-joint',
    titleEn: 'Senior Citizen Joint & Immunity Plan',
    titleHi: 'वरिष्ठ नागरिक जोड़, हड्डी और इम्यूनिटी योजना',
    subtitleEn: 'Calcium, Vitamin D3, easy-to-digest warm meals & gentle knee mobility',
    subtitleHi: 'कैल्शियम, विटामिन डी3, सुपाच्य गर्म भोजन और घुटनों का हल्का व्यायाम',
    targetSpecialization: 'Orthopedic',
    badgeColor: 'from-sky-500 to-blue-700',
    dailyTargets: {
      steps: '4,500 steps',
      waterGlasses: 8,
      sleepHours: '8.0 hrs',
      pranayamaMins: 20,
    },
    voiceSummaryEn:
      'Senior Citizen Joint and Immunity Plan: Sit in morning sunlight for 20 minutes, include ragi, sesame seeds, and turmeric milk for bone strength, and do gentle seated knee stretching.',
    voiceSummaryHi:
      'वरिष्ठ नागरिक जोड़ और इम्यूनिटी योजना: सुबह 20 मिनट हल्की धूप में बैठें, हड्डियों की मजबूती के लिए रागी, तिल और हल्दी वाला दूध लें तथा हल्के व्यायाम करें।',
    schedule: [
      {
        id: 'sj-1',
        time: '07:00 AM',
        periodEn: 'Morning Sunlight',
        periodHi: 'सुबह की धूप',
        titleEn: '20-Min Morning Sunlight + Warm Ginger-Tulsi Water',
        titleHi: '20 मिनट सुबह की धूप + गुनगुना अदरक-तुलसी पानी',
        detailsEn: 'Natural Vitamin D synthesis and anti-inflammatory joint relief',
        detailsHi: 'प्राकृतिक विटामिन-डी और जोड़ों की जकड़न में आराम',
        calories: '20 kcal',
      },
      {
        id: 'sj-2',
        time: '08:45 AM',
        periodEn: 'Breakfast',
        periodHi: 'नाश्ता',
        titleEn: 'Warm Ragi Porridge / Upma with White Sesame (Til) Topping',
        titleHi: 'गर्म रागी दलिया या उपमा (सफेद तिल के साथ)',
        detailsEn: 'Ragi and sesame have 3x more bioavailable calcium than refined grains',
        detailsHi: 'रागी और तिल हड्डियों को भरपूर कैल्शियम प्रदान करते हैं',
        calories: '280 kcal',
      },
      {
        id: 'sj-3',
        time: '01:00 PM',
        periodEn: 'Lunch',
        periodHi: 'दोपहर का भोजन',
        titleEn: 'Soft Phulka with Ghee, Moong-Masoor Dal & Drumstick (Sahjan) Curry',
        titleHi: 'घी लगी नरम रोटी, मूंग दाल और सहजन (मोरिंगा) की सब्जी',
        detailsEn: 'Drumstick pods reduce knee inflammation and strengthen cartilage',
        detailsHi: 'सहजन की फली घुटनों के दर्द और सूजन को कम करने में अत्यंत लाभकारी',
        calories: '400 kcal',
      },
      {
        id: 'sj-4',
        time: '05:00 PM',
        periodEn: 'Evening Mobility',
        periodHi: 'शाम का व्यायाम',
        titleEn: 'Gentle Chair Yoga & Steamed Sweet Potato / Papaya Bowl',
        titleHi: 'कुर्सी पर हल्का योग + पपीता या उबली शकरकंद',
        detailsEn: 'Improves digestion and knee joint lubrication without strain',
        detailsHi: 'पाचन तंत्र और घुटनों की गतिशीलता को बेहतर बनाता है',
        calories: '130 kcal',
      },
      {
        id: 'sj-5',
        time: '08:15 PM',
        periodEn: 'Dinner & Bedtime',
        periodHi: 'रात्रि भोजन',
        titleEn: 'Warm Vegetable Daliya + Golden Haldi-Nutmeg Warm Milk at 9:15 PM',
        titleHi: 'गर्म वेजिटेबल दलिया + सोने से पहले हल्दी वाला गुनगुना दूध',
        detailsEn: 'Curcumin aids overnight muscle recovery and restful deep sleep',
        detailsHi: 'हल्दी वाला दूध मांसपेशियों के दर्द में राहत और गहरी नींद देता है',
        calories: '320 kcal',
      },
    ],
    clinicalTipsEn: [
      'Use anti-skid mats in bathrooms and good night-lights in hallways.',
      'Avoid sitting cross-legged on hard floors for prolonged periods.',
      'Get bone density, Vitamin D3, and B12 levels checked annually.',
    ],
    clinicalTipsHi: [
      'बाथरूम में फिसलन-रोधी मैट और रात में हल्की रोशनी अवश्य रखें।',
      'ज़मीन पर लंबे समय तक पालथी मारकर बैठने से बचें।',
      'साल में एक बार विटामिन डी3, बी12 और कैल्शियम की जांच कराएं।',
    ],
  },
  {
    id: 'stress-sleep',
    titleEn: 'Mindfulness, Sleep & Pranayama Plan',
    titleHi: 'मानसिक शांति, गहरी नींद और प्राणायाम योजना',
    subtitleEn: 'Guided 4-4-4 breathing, digital detox, Ashwagandha & nervous system reset',
    subtitleHi: '4-4-4 श्वास अभ्यास, तनाव मुक्ति और तंत्रिका तंत्र संतुलन',
    targetSpecialization: 'General Physician',
    badgeColor: 'from-indigo-500 to-sky-600',
    dailyTargets: {
      steps: '6,000 steps',
      waterGlasses: 8,
      sleepHours: '8.0 hrs',
      pranayamaMins: 25,
    },
    voiceSummaryEn:
      'Mindfulness, Sleep and Pranayama Plan: Practice 15 minutes of Bhramari and Anulom Vilom breathing, take magnesium-rich pumpkin seeds and banana, and switch off screens 45 minutes before sleep.',
    voiceSummaryHi:
      'मानसिक शांति और गहरी नींद योजना: प्रतिदिन 15 मिनट भ्रामरी और अनुलोम-विलोम प्राणायाम करें, सोने से 45 मिनट पहले मोबाइल बंद करें और शांत संगीत या ध्यान का अभ्यास करें।',
    schedule: [
      {
        id: 'ss-1',
        time: '06:30 AM',
        periodEn: 'Morning Mindfulness',
        periodHi: 'प्रातः ध्यान',
        titleEn: '15-Min Anulom Vilom & Bhramari Pranayama + Tulsi Brahmi Tea',
        titleHi: '15 मिनट अनुलोम-विलोम व भ्रामरी प्राणायाम + तुलसी-ब्राह्मी पेय',
        detailsEn: 'Lowers morning cortisol surge and calms the vagus nerve',
        detailsHi: 'सुबह के तनाव को कम कर मन को शांत और एकाग्र करता है',
        calories: '30 kcal',
      },
      {
        id: 'ss-2',
        time: '08:30 AM',
        periodEn: 'Breakfast',
        periodHi: 'नाश्ता',
        titleEn: 'Poha with Peanuts, Curry Leaves & 1 Ripe Banana',
        titleHi: 'मूंगफली-कड़ी पत्ता पोहा और 1 पका केला',
        detailsEn: 'Rich in Vitamin B6 and tryptophan for natural serotonin production',
        detailsHi: 'विटामिन बी6 से भरपूर, दिन भर सकारात्मक ऊर्जा बनाए रखता है',
        calories: '330 kcal',
      },
      {
        id: 'ss-3',
        time: '01:15 PM',
        periodEn: 'Balanced Lunch',
        periodHi: 'दोपहर का भोजन',
        titleEn: 'Jeera Brown Rice / Roti, Rajma or Dal Tadka & Probiotic Curd',
        titleHi: 'रोटी/चावल, दाल तड़का, मौसमी सब्जी और ताज़ा दही',
        detailsEn: 'Gut-brain axis probiotics support calm mood and steady energy',
        detailsHi: 'ताज़ा दही पाचन और मानसिक प्रसन्नता दोनों के लिए उत्तम है',
        calories: '440 kcal',
      },
      {
        id: 'ss-4',
        time: '05:30 PM',
        periodEn: 'Sunset Unwind',
        periodHi: 'शाम का विश्राम',
        titleEn: 'Pumpkin & Sunflower Seeds Mix + Evening Park Stroll',
        titleHi: 'कद्दू और सूरजमुखी के बीज + शाम को पार्क में टहलना',
        detailsEn: 'Natural magnesium relaxes tense neck and shoulder muscles',
        detailsHi: 'मैग्नीशियम युक्त बीज मांसपेशियों के तनाव को दूर करते हैं',
        calories: '150 kcal',
      },
      {
        id: 'ss-5',
        time: '09:00 PM',
        periodEn: 'Sleep Ritual',
        periodHi: 'रात्रि विश्राम',
        titleEn: '45-Min Screen Detox + Chamomile / Cardamom Warm Milk & 4-4-4 Breathing',
        titleHi: 'मोबाइल से दूरी + इलायची वाला गुनगुना दूध और 4-4-4 गहरी श्वास',
        detailsEn: 'Boosts natural melatonin for uninterrupted 8-hour sleep',
        detailsHi: 'बिना रुकावट 8 घंटे की गहरी और सुकून भरी नींद में सहायक',
        calories: '140 kcal',
      },
    ],
    clinicalTipsEn: [
      'Avoid coffee or strong tea after 4:00 PM.',
      'Practice 10 cycles of 4-4-4 box breathing whenever feeling overwhelmed.',
      'Keep your bedroom cool, dark, and quiet for deep REM sleep.',
    ],
    clinicalTipsHi: [
      'शाम 4 बजे के बाद कॉफी या कड़क चाय पीने से बचें।',
      'तनाव महसूस होने पर 10 बार गहरी सांस (4-4-4 अभ्यास) लें।',
      'सोने का कमरा शांत और आरामदायक रखें।',
    ],
  },
];

const MOOD_OPTIONS = [
  {
    id: 'happy',
    emoji: '😊',
    labelEn: 'Energetic',
    labelHi: 'ऊर्जावान',
    color: 'bg-amber-100 border-amber-300 text-amber-900',
    tipEn: 'Wonderful energy! Maintain your hydration (8 glasses) and complete your 30-min evening walk.',
    tipHi: 'बहुत बढ़िया! आज 8 गिलास पानी पिएं और अपनी 30 मिनट की शाम की सैर पूरी करें।',
  },
  {
    id: 'calm',
    emoji: '😌',
    labelEn: 'Peaceful',
    labelHi: 'शांत',
    color: 'bg-emerald-100 border-emerald-300 text-emerald-900',
    tipEn: 'Your mind and vitals are in harmony. Great time for 10 minutes of mindful stretching.',
    tipHi: 'आपका मन शांत है। 10 मिनट हल्का योग और स्ट्रेचिंग करने के लिए उत्तम समय है।',
  },
  {
    id: 'neutral',
    emoji: '😐',
    labelEn: 'Steady',
    labelHi: 'सामान्य',
    color: 'bg-sky-100 border-sky-300 text-sky-900',
    tipEn: 'Take a 5-minute sun break and drink a glass of lemon or coconut water to refresh.',
    tipHi: '5 मिनट धूप में टहलें और ताज़गी के लिए नींबू पानी या छाछ लें।',
  },
  {
    id: 'tired',
    emoji: '😔',
    labelEn: 'Tired',
    labelHi: 'थकान',
    color: 'bg-indigo-100 border-indigo-300 text-indigo-900',
    tipEn: 'Rest your eyes from screens for 20 minutes and have soaked almonds or warm dal soup.',
    tipHi: '20 मिनट स्क्रीन से आंखों को आराम दें और भीगे बादाम या गर्म सूप लें।',
  },
  {
    id: 'stressed',
    emoji: '😤',
    labelEn: 'Stressed',
    labelHi: 'तनाव',
    color: 'bg-rose-100 border-rose-300 text-rose-900',
    tipEn: 'Start the Guided Breathing timer on the right for 3 minutes of 4-4-4 Anulom Vilom.',
    tipHi: 'दाईं ओर दिए गए "Guided Breathing" बटन को दबाकर 3 मिनट गहरी सांस का अभ्यास करें।',
  },
];

export function HealthGuideWellnessPage() {
  const {
    language,
    setLanguage,
    user,
    openAuthModal,
    logoutUser,
    clinics,
  } = useAwaaz();

  // Interactive Vitals State
  const [stepsCount, setStepsCount] = useState<number>(5484);
  const [waterGlasses, setWaterGlasses] = useState<number>(7);
  const [activeMins, setActiveMins] = useState<number>(58);
  const [caloriesBurned, setCaloriesBurned] = useState<number>(321);

  // Selected Health Guide Plan
  const [selectedPlanId, setSelectedPlanId] = useState<string>('heart-bp');
  const [completedMealIds, setCompletedMealIds] = useState<string[]>(['hb-1', 'hb-2']);
  const [isSpeakingPlan, setIsSpeakingPlan] = useState<boolean>(false);

  // Guided Breathing & Meditation Timer State
  const [isBreathingActive, setIsBreathingActive] = useState<boolean>(false);
  const [breathingSeconds, setBreathingSeconds] = useState<number>(612); // 10:12 matching screenshot
  const [breathPhase, setBreathPhase] = useState<'Inhale (श्वास लें)' | 'Hold (रोकें)' | 'Exhale (छोड़ें)'>('Inhale (श्वास लें)');

  // Mood Tracker State
  const [selectedMoodId, setSelectedMoodId] = useState<string>('calm');

  // Booking Modal State for Tele-Consult / Specialist
  const [modalClinic, setModalClinic] = useState<ClinicInfo | null>(null);

  const activePlan =
    HEALTH_GUIDE_PLANS.find((p) => p.id === selectedPlanId) || HEALTH_GUIDE_PLANS[0];

  const activeMood =
    MOOD_OPTIONS.find((m) => m.id === selectedMoodId) || MOOD_OPTIONS[1];

  // Calculate dynamic Radial Wellness Score from interactive trackers
  const stepRatio = Math.min(1, stepsCount / 8000);
  const waterRatio = Math.min(1, waterGlasses / 8);
  const mealRatio = Math.min(1, completedMealIds.length / activePlan.schedule.length);
  const overallWellnessScore = Math.min(
    99,
    Math.round(74 + stepRatio * 9 + waterRatio * 8 + mealRatio * 8)
  );

  const cardioProgress = Math.min(99, Math.round(84 + stepRatio * 10));
  const nutritionProgress = Math.min(99, Math.round(75 + mealRatio * 20));
  const recoveryProgress = Math.min(99, Math.round(86 + waterRatio * 6));

  useEffect(() => {
    if (!isBreathingActive) return;
    const interval = setInterval(() => {
      setBreathingSeconds((prev) => (prev > 0 ? prev - 1 : 600));
      const cycle = Math.floor(Date.now() / 4000) % 3;
      if (cycle === 0) setBreathPhase('Inhale (श्वास लें)');
      else if (cycle === 1) setBreathPhase('Hold (रोकें)');
      else setBreathPhase('Exhale (छोड़ें)');
    }, 1000);
    return () => clearInterval(interval);
  }, [isBreathingActive]);

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const toggleMealCompleted = (mealId: string) => {
    setCompletedMealIds((prev) =>
      prev.includes(mealId) ? prev.filter((id) => id !== mealId) : [...prev, mealId]
    );
  };

  const handleSpeakHealthGuide = async () => {
    if (isSpeakingPlan) {
      speechSynthesizer.stop();
      setIsSpeakingPlan(false);
      return;
    }
    setIsSpeakingPlan(true);
    try {
      const text =
        language === 'hi-IN' ? activePlan.voiceSummaryHi : activePlan.voiceSummaryEn;
      await speechSynthesizer.speak(text, language);
    } finally {
      setIsSpeakingPlan(false);
    }
  };

  // Find a matching doctor/clinic in MP for the active Health Guide Plan
  const recommendedClinic =
    clinics.find((c) =>
      c.doctors.some(
        (d) =>
          d.specialization.toLowerCase() ===
          activePlan.targetSpecialization.toLowerCase()
      )
    ) || clinics[0];

  const featuredDoctor = recommendedClinic?.doctors[0];

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-100/75 via-teal-50/50 to-emerald-50/60 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-10">
        {/* TOP SUPER APP HERO BANNER MATCHING image_5043f269.png */}
        <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-sky-200/80 via-cyan-100/85 to-emerald-100/80 border border-white/90 shadow-lg p-6 sm:p-8">
          {/* Decorative soft sun & leaf glow */}
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[220px] rounded-full bg-white/70 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-900/10 border border-teal-800/15 text-xs font-extrabold tracking-widest text-teal-900 uppercase">
                <Sparkles className="w-3.5 h-3.5 text-teal-700" />
                <span>Awaaz · Voice-First Health & Wellness Ecosystem</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 font-display">
                Health & Wellness{' '}
                <span className="bg-gradient-to-r from-teal-800 via-sky-700 to-emerald-700 bg-clip-text text-transparent">
                  SUPER APP
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {language === 'hi-IN'
                  ? 'दैनिक वाइटल्स ट्रैकर, डॉक्टर टेली-कंसल्ट, भारतीय डाइट व हेल्थ गाइड प्लान, और प्राणायाम ध्यान — एक ही सुपर ऐप में।'
                  : 'Track daily heart vitals & sleep, consult verified MP doctors, follow personalized bilingual Indian Health Guide Plans, and practice guided Pranayama.'}
              </p>
            </div>

            {/* Right: Language Switcher & User Account / Register-Login Quick Action */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center bg-white/80 backdrop-blur-md p-1 rounded-2xl border border-teal-200/80 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setLanguage('hi-IN')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all min-h-[38px] ${
                    language === 'hi-IN'
                      ? 'bg-teal-700 text-white shadow-2xs'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  हिंदी (hi-IN)
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en-IN')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all min-h-[38px] ${
                    language === 'en-IN'
                      ? 'bg-teal-700 text-white shadow-2xs'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  English (en-IN)
                </button>
              </div>

              {user ? (
                <div className="flex items-center gap-2 bg-white/90 backdrop-blur-md px-4 py-2 rounded-2xl border border-teal-200 shadow-2xs">
                  <div className="text-left">
                    <div className="text-xs font-extrabold text-slate-900">{user.name}</div>
                    <div className="text-[11px] font-mono text-teal-700 tabular-nums">
                      +91 {user.phone} · {overallWellnessScore}% Wellness
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={logoutUser}
                    className="ml-2 p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                    title="Sign Out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openAuthModal('LOGIN')}
                    className="px-4 py-2.5 rounded-2xl bg-white/90 hover:bg-white text-teal-900 border border-teal-200 text-xs font-bold shadow-2xs transition-all inline-flex items-center gap-1.5 min-h-[42px]"
                  >
                    <LogIn className="w-3.5 h-3.5 text-teal-700" />
                    <span>User Login</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal('REGISTER')}
                    className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-teal-700 to-emerald-600 hover:from-teal-800 hover:to-emerald-700 text-white text-xs font-bold shadow-sm transition-all inline-flex items-center gap-1.5 min-h-[42px]"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>User Register</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 4 SIGNATURE GLOSSY ROUNDED-SQUARE SUPER APP PILLAR BADGES (Bottom of image_5043f269.png) */}
          <div className="relative z-10 mt-7 pt-6 border-t border-teal-900/10 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <a
              href="#vitals-dashboard"
              className="group bg-white/85 hover:bg-white backdrop-blur-md border border-white rounded-2xl p-3.5 flex items-center gap-3.5 shadow-sm hover:shadow-md transition-all"
            >
              <HeartVitalsPillarIcon className="w-13 h-13 group-hover:scale-105 transition-transform" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-slate-900 truncate">
                  1. Heart & Vitals
                </div>
                <div className="text-[11px] text-slate-600 truncate">
                  72 BPM · {stepsCount.toLocaleString()} steps
                </div>
              </div>
            </a>

            <a
              href="#tele-consult"
              className="group bg-white/85 hover:bg-white backdrop-blur-md border border-white rounded-2xl p-3.5 flex items-center gap-3.5 shadow-sm hover:shadow-md transition-all"
            >
              <StethoscopeConsultPillarIcon className="w-13 h-13 group-hover:scale-105 transition-transform" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-slate-900 truncate">
                  2. Doctor Consult
                </div>
                <div className="text-[11px] text-slate-600 truncate">
                  Voice & Video Slot Booking
                </div>
              </div>
            </a>

            <a
              href="#health-guide-plan"
              className="group bg-white/85 hover:bg-white backdrop-blur-md border border-white rounded-2xl p-3.5 flex items-center gap-3.5 shadow-sm hover:shadow-md transition-all"
            >
              <AppleNutritionPillarIcon className="w-13 h-13 group-hover:scale-105 transition-transform" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-slate-900 truncate">
                  3. Health Guide Plan
                </div>
                <div className="text-[11px] text-slate-600 truncate">
                  Bilingual Diet & Routine
                </div>
              </div>
            </a>

            <a
              href="#mindfulness-yoga"
              className="group bg-white/85 hover:bg-white backdrop-blur-md border border-white rounded-2xl p-3.5 flex items-center gap-3.5 shadow-sm hover:shadow-md transition-all"
            >
              <LotusWellnessPillarIcon className="w-13 h-13 group-hover:scale-105 transition-transform" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-slate-900 truncate">
                  4. Yoga & Breathing
                </div>
                <div className="text-[11px] text-slate-600 truncate">
                  Pranayama & Mood Tracker
                </div>
              </div>
            </a>
          </div>
        </section>

        {/* 4-SCREEN SUPER APP SHOWCASE GRID DIRECTLY MATCHING image_5043f269.png */}
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 items-stretch">
          {/* SCREEN 1 (Leftmost Phone in image_5043f269.png): Health Dashboard, Steps, Heart Rate ECG, Sleep Ring & Healthy Meal */}
          <div
            id="vitals-dashboard"
            className="bg-white/95 backdrop-blur-md border-4 border-sky-100 rounded-[2.2rem] p-5 shadow-xl flex flex-col justify-between space-y-4"
          >
            <div className="space-y-4">
              {/* Top Phone Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <span className="text-xs font-extrabold text-slate-800 font-display flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-sky-600" />
                  <span>Health Dashboard</span>
                </span>
                <span className="text-[11px] font-mono font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full tabular-nums">
                  LIVE VITALS
                </span>
              </div>

              {/* Steps Counter Card with +500 interactive button */}
              <div className="bg-sky-50/70 border border-sky-100 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-sky-500 text-white flex items-center justify-center font-bold text-xs shadow-2xs">
                      👣
                    </div>
                    <div>
                      <div className="text-xl font-black text-slate-900 font-mono tabular-nums leading-none">
                        {stepsCount.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                        Goal: 8,000 steps
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStepsCount((s) => s + 500);
                      setCaloriesBurned((c) => c + 22);
                      setActiveMins((m) => m + 5);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>500</span>
                  </button>
                </div>
                <div className="w-full h-2 bg-sky-200/70 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, Math.round((stepsCount / 8000) * 100))}%` }}
                    className="h-full bg-gradient-to-r from-sky-500 to-teal-500 rounded-full transition-all duration-500"
                  />
                </div>
              </div>

              {/* Mini 3-Metric Pills: Calories, Active Mins, Water */}
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 text-center">
                  <Flame className="w-4 h-4 text-amber-500 mx-auto mb-0.5" />
                  <div className="text-sm font-black text-slate-900 font-mono tabular-nums">
                    {caloriesBurned}
                  </div>
                  <div className="text-[10px] text-slate-500">Calories</div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 text-center">
                  <Clock className="w-4 h-4 text-sky-500 mx-auto mb-0.5" />
                  <div className="text-sm font-black text-slate-900 font-mono tabular-nums">
                    {activeMins}m
                  </div>
                  <div className="text-[10px] text-slate-500">Active</div>
                </div>
                <button
                  type="button"
                  onClick={() => setWaterGlasses((w) => Math.min(12, w + 1))}
                  className="bg-teal-50 hover:bg-teal-100/80 border border-teal-200 rounded-xl p-2.5 text-center transition-colors"
                  title="Tap to log +1 glass of water"
                >
                  <Droplets className="w-4 h-4 text-teal-600 mx-auto mb-0.5" />
                  <div className="text-sm font-black text-teal-900 font-mono tabular-nums">
                    {waterGlasses}/8
                  </div>
                  <div className="text-[10px] text-teal-700 font-semibold">+ Water</div>
                </button>
              </div>

              {/* Heart Rate ECG Waveform Card */}
              <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 space-y-1.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                    <span>Heart Rate</span>
                  </span>
                  <span className="text-xs font-mono font-extrabold text-rose-600 tabular-nums">
                    72 BPM
                  </span>
                </div>
                <svg viewBox="0 0 220 46" className="w-full h-11 overflow-visible" fill="none">
                  <path
                    d="M0 26 H25 L32 14 L38 36 L46 6 L54 40 L60 22 L68 26 H105 L112 13 L118 35 L126 5 L134 39 L140 22 L148 26 H185 L192 15 L198 34 L205 10 L212 35 L220 26"
                    stroke="#0284C7"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              {/* Sleep Quality Ring + Weekly Bars */}
              <div className="bg-sky-50/50 border border-sky-100 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="relative w-12 h-12 rounded-full border-4 border-teal-500 flex flex-col items-center justify-center bg-white">
                    <span className="text-[11px] font-black text-slate-900 font-mono tabular-nums">
                      88%
                    </span>
                    <span className="text-[8px] text-slate-500">Sleep</span>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1">
                      <Moon className="w-3.5 h-3.5 text-sky-600" />
                      <span>7h 30m</span>
                    </div>
                    <div className="text-[10px] text-slate-500">Deep REM · Optimal</div>
                  </div>
                </div>
                <div className="flex items-end gap-1 h-9">
                  {[55, 70, 82, 65, 90, 85, 88].map((h, i) => (
                    <div
                      key={i}
                      style={{ height: `${h}%` }}
                      className={`w-1.5 rounded-full ${
                        i === 6 ? 'bg-teal-600' : 'bg-sky-300'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Healthy Meal Recommendation Pill */}
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/80 rounded-2xl p-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Utensils className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-900 truncate">
                  {activePlan.schedule[1]?.titleEn || 'Moong Chilla & Sprouts'}
                </div>
                <div className="text-[11px] text-teal-800 font-mono tabular-nums">
                  Recommended Today · {activePlan.schedule[1]?.calories}
                </div>
              </div>
            </div>
          </div>

          {/* SCREEN 2 (Center-Left Deep-Teal Phone in image_5043f269.png): Radial Heart-Pulse Gauge & 3 Progress Cards */}
          <div className="bg-gradient-to-b from-[#134E5E] via-[#0D7377] to-[#115E59] text-white border-4 border-sky-100 rounded-[2.2rem] p-5 shadow-xl flex flex-col justify-between space-y-4 relative overflow-hidden">
            {/* Soft bokeh sparkles */}
            <div className="absolute top-12 left-6 w-20 h-20 rounded-full bg-teal-300/15 blur-xl pointer-events-none" />
            <div className="absolute bottom-16 right-4 w-24 h-24 rounded-full bg-sky-300/15 blur-xl pointer-events-none" />

            <div className="relative z-10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-xs text-[11px] font-bold tracking-wider uppercase text-teal-100">
                  Awaaz Vital Score
                </span>
                <span className="text-xs font-mono text-teal-200 tabular-nums">
                  {completedMealIds.length}/{activePlan.schedule.length} Routine Done
                </span>
              </div>

              {/* Central Radial Heart-Pulse Gauge Ring */}
              <RadialWellnessGauge score={overallWellnessScore} size={176} />

              {/* 3 Horizontal White Frosted Progress Cards matching center-left phone in image_5043f269.png */}
              <div className="space-y-2.5 pt-1">
                {/* Card 1: 92% Cardio & Vitals */}
                <div className="bg-white/95 text-slate-900 rounded-2xl p-3 shadow-md flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-500 to-teal-600 text-white flex items-center justify-center shrink-0">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <span className="truncate text-slate-800">Cardio & BP Stability</span>
                      <span className="font-mono font-black text-teal-700 tabular-nums">
                        {cardioProgress}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${cardioProgress}%` }}
                        className="h-full bg-gradient-to-r from-sky-500 to-teal-500 rounded-full"
                      />
                    </div>
                  </div>
                </div>

                {/* Card 2: 88% Diet & Nutrition Guide */}
                <div className="bg-white/95 text-slate-900 rounded-2xl p-3 shadow-md flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shrink-0 font-bold text-base">
                    🍊
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <span className="truncate text-slate-800">Indian Diet Plan</span>
                      <span className="font-mono font-black text-emerald-700 tabular-nums">
                        {nutritionProgress}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${nutritionProgress}%` }}
                        className="h-full bg-gradient-to-r from-amber-400 to-emerald-500 rounded-full"
                      />
                    </div>
                  </div>
                </div>

                {/* Card 3: 90% Hydration & Sleep Recovery */}
                <div className="bg-white/95 text-slate-900 rounded-2xl p-3 shadow-md flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center shrink-0 font-bold text-base">
                    🌿
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <span className="truncate text-slate-800">Sleep & Hydration</span>
                      <span className="font-mono font-black text-teal-700 tabular-nums">
                        {recoveryProgress}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${recoveryProgress}%` }}
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom 7-Day Streak Strip */}
            <div className="relative z-10 bg-white/15 backdrop-blur-xs rounded-2xl p-2.5 flex items-center justify-between">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                <div
                  key={i}
                  className={`w-7 h-7 rounded-lg text-[11px] font-bold flex items-center justify-center ${
                    i <= 4
                      ? 'bg-emerald-400 text-slate-950 shadow-2xs'
                      : 'bg-white/20 text-white'
                  }`}
                >
                  {d}
                </div>
              ))}
            </div>
          </div>

          {/* SCREEN 3 (Center-Right Phone in image_5043f269.png): Doctor Video/Voice Tele-Consult & Instant Appointment */}
          <div
            id="tele-consult"
            className="bg-white/95 backdrop-blur-md border-4 border-sky-100 rounded-[2.2rem] p-5 shadow-xl flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3.5">
              {/* Doctor Video Consult Stage */}
              <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-sky-100 via-teal-50 to-slate-100 border border-sky-200 p-4 flex flex-col items-center text-center">
                {/* Picture-in-Picture Patient Mini Preview (Top-Right like screenshot) */}
                <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-xs border border-slate-200 rounded-xl px-2.5 py-1.5 shadow-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-[10px] font-bold text-slate-700">
                    {user ? user.name.split(' ')[0] : 'Patient'}
                  </span>
                </div>

                {/* Live Tele-Health Badge */}
                <div className="self-start px-2.5 py-0.5 rounded-full bg-teal-700 text-white text-[10px] font-bold mb-2">
                  MP Tele-Care
                </div>

                <DoctorAvatar
                  name={featuredDoctor?.name || 'Dr. Rajeshwar Sharma'}
                  specialization={
                    featuredDoctor?.specialization || activePlan.targetSpecialization
                  }
                  size="lg"
                />

                <h3 className="mt-2.5 text-base font-extrabold text-slate-900 font-display">
                  {featuredDoctor?.name || 'Dr. Rajeshwar Sharma'}
                </h3>
                <p className="text-xs font-semibold text-teal-700">
                  {featuredDoctor?.specialization || activePlan.targetSpecialization} ·{' '}
                  {recommendedClinic?.city || 'Indore'}
                </p>

                {/* Verified Green Checkmark Pill overlapping bottom like screenshot */}
                <div className="mt-3 w-full bg-white rounded-xl p-2.5 border border-emerald-200 shadow-2xs flex items-center gap-2.5 text-left">
                  <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      Verified Clinical Guide
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {recommendedClinic?.name || 'Arogya Sevashram Clinic'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Prescription & Consultation Care Checklist */}
              <div className="bg-slate-50 border border-slate-200/70 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Doctor’s Care Notes
                  </span>
                  <span className="text-[11px] font-mono font-bold text-teal-700 tabular-nums">
                    ₹{featuredDoctor?.consultationFee || 400}/visit
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {(language === 'hi-IN'
                    ? activePlan.clinicalTipsHi
                    : activePlan.clinicalTipsEn
                  ).map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-600 mt-1.5 shrink-0" />
                      <span className="leading-snug">{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Book Slot & Voice Assistant Actions */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => recommendedClinic && setModalClinic(recommendedClinic)}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-2 min-h-[42px]"
              >
                <Calendar className="w-4 h-4" />
                <span>Book Specialist Slot Now</span>
              </button>
              <Link
                to="/"
                className="w-full py-2 px-4 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 min-h-[38px]"
              >
                <span>Speak to AI Voice Assistant</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* SCREEN 4 (Rightmost Phone in image_5043f269.png): Wellness, Serene Meditation, Guided Breathing & 5-Emoji Mood Tracker */}
          <div
            id="mindfulness-yoga"
            className="bg-white/95 backdrop-blur-md border-4 border-sky-100 rounded-[2.2rem] p-5 shadow-xl flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3.5">
              {/* Top Phone Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <span className="text-xs font-extrabold text-slate-800 font-display flex items-center gap-1.5">
                  <Sun className="w-4 h-4 text-teal-600" />
                  <span>Wellness & Yoga</span>
                </span>
                <span className="text-[11px] font-mono font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                  PRANAYAMA
                </span>
              </div>

              {/* Illustrated Meditation Nature Hero Card with 10:12 Timer */}
              <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-sky-200 via-teal-100 to-emerald-200 p-4 text-center border border-teal-200">
                {/* Custom SVG Meditating Yogi Illustration matching rightmost screen */}
                <svg viewBox="0 0 180 125" className="w-36 h-28 mx-auto" fill="none">
                  {/* Soft sun halo */}
                  <circle cx="90" cy="54" r="38" fill="#FFFFFF" fillOpacity="0.6" />
                  {/* Hills & water */}
                  <path
                    d="M10 110 Q55 88 95 106 T170 104 L170 122 L10 122 Z"
                    fill="#10B981"
                    fillOpacity="0.35"
                  />
                  {/* Lotus Pad */}
                  <ellipse cx="90" cy="108" rx="44" ry="8" fill="#0D9488" fillOpacity="0.45" />
                  {/* Meditating Silhouette */}
                  <circle cx="90" cy="36" r="11" fill="#1E293B" />
                  {/* Torso */}
                  <path
                    d="M76 52 C76 48 104 48 104 52 L108 86 L72 86 Z"
                    fill="#0284C7"
                  />
                  {/* Crossed legs in lotus pose */}
                  <path
                    d="M60 96 C66 84 114 84 120 96 C112 104 68 104 60 96 Z"
                    fill="#1E3A8A"
                  />
                  {/* Arms resting on knees */}
                  <path
                    d="M76 54 L62 84 M104 54 L118 84"
                    stroke="#FDBA74"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>

                <div className="mt-1 flex items-center justify-between text-xs font-bold text-teal-950 bg-white/75 backdrop-blur-xs px-3 py-1.5 rounded-xl">
                  <span>Serene Meditation</span>
                  <span className="font-mono font-black tabular-nums">
                    {formatTimer(breathingSeconds)}
                  </span>
                </div>
              </div>

              {/* Guided Breathing Interactive Box */}
              <div className="bg-sky-50/80 border border-sky-200/80 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wind className="w-4 h-4 text-teal-700" />
                    <div>
                      <div className="text-xs font-extrabold text-slate-900">
                        Breathing · 4-4-4
                      </div>
                      <div className="text-[11px] font-semibold text-teal-700">
                        {isBreathingActive ? breathPhase : 'Anulom Vilom Calm'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsBreathingActive((prev) => !prev)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold text-white shadow-2xs transition-all inline-flex items-center gap-1 min-h-[36px] ${
                      isBreathingActive
                        ? 'bg-rose-600 hover:bg-rose-700'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    {isBreathingActive ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>Start</span>
                      </>
                    )}
                  </button>
                </div>

                {isBreathingActive && (
                  <div className="p-2.5 rounded-xl bg-white border border-teal-200 text-center text-xs font-bold text-teal-900 animate-pulse">
                    {breathPhase} · Keep shoulders relaxed
                  </div>
                )}
              </div>

              {/* 5-Emoji Mood Selector Row matching bottom of rightmost phone */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span>How are you feeling today?</span>
                  <span className="text-teal-700">
                    {language === 'hi-IN' ? activeMood.labelHi : activeMood.labelEn}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {MOOD_OPTIONS.map((m) => {
                    const isSelected = m.id === selectedMoodId;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedMoodId(m.id)}
                        className={`py-2 rounded-xl border text-lg flex flex-col items-center justify-center transition-all ${
                          isSelected
                            ? `${m.color} scale-105 shadow-xs font-bold`
                            : 'bg-slate-50 border-slate-200 opacity-75 hover:opacity-100'
                        }`}
                        title={m.labelEn}
                      >
                        <span>{m.emoji}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Personalized Mood Tip Box */}
            <div className="p-3 rounded-2xl bg-teal-50/90 border border-teal-200 text-[11px] text-teal-950 leading-relaxed">
              <strong className="font-bold">AI Wellness Tip: </strong>
              {language === 'hi-IN' ? activeMood.tipHi : activeMood.tipEn}
            </div>
          </div>
        </section>

        {/* SECTION 2: INTERACTIVE PERSONALIZED HEALTH GUIDE PLAN (Bilingual Diet, Routine & Voice Read-Aloud) */}
        <section
          id="health-guide-plan"
          className="bg-white/95 backdrop-blur-md border border-teal-100 rounded-3xl p-6 sm:p-8 shadow-md space-y-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-teal-700 uppercase tracking-wider mb-1">
                <Sparkles className="w-4 h-4" />
                <span>DOCTOR-CURATED INDIAN HEALTH GUIDE PLANS</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display">
                {language === 'hi-IN'
                  ? 'व्यक्तिगत स्वास्थ्य और दैनिक आहार मार्गदर्शिका (Health Guide Plan)'
                  : 'Personalized Health Guide & Daily Nutrition Plan'}
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                {language === 'hi-IN'
                  ? 'अपनी स्वास्थ्य आवश्यकता चुनें, आवाज़ में सुनें और दैनिक भोजन व दिनचर्या को टिक करके अपना वेलनेस स्कोर बढ़ाएं।'
                  : 'Select a clinical condition plan below, listen to the voice guide in Hindi or English, and check off your daily meals.'}
              </p>
            </div>

            {/* Voice Read-Aloud Button */}
            <button
              type="button"
              onClick={handleSpeakHealthGuide}
              className={`px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold shadow-sm transition-all inline-flex items-center gap-2 min-h-[46px] shrink-0 ${
                isSpeakingPlan
                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                  : 'bg-gradient-to-r from-teal-700 to-sky-700 text-white hover:from-teal-800 hover:to-sky-800'
              }`}
            >
              {isSpeakingPlan ? (
                <>
                  <VolumeX className="w-4 h-4" />
                  <span>Stop Voice Guide</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" />
                  <span>
                    {language === 'hi-IN'
                      ? 'हेल्थ गाइड आवाज़ में सुनें (Listen)'
                      : 'Listen to Health Guide Plan'}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* 4 Condition Health Plan Tabs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {HEALTH_GUIDE_PLANS.map((plan) => {
              const isSelected = plan.id === selectedPlanId;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => {
                    setSelectedPlanId(plan.id);
                    setCompletedMealIds([plan.schedule[0].id]);
                  }}
                  className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2 ${
                    isSelected
                      ? 'bg-gradient-to-br from-teal-700 to-sky-800 text-white border-teal-700 shadow-md'
                      : 'bg-slate-50/90 hover:bg-white text-slate-800 border-slate-200'
                  }`}
                >
                  <div className="text-sm font-extrabold font-display">
                    {language === 'hi-IN' ? plan.titleHi : plan.titleEn}
                  </div>
                  <div
                    className={`text-xs line-clamp-2 ${
                      isSelected ? 'text-teal-100' : 'text-slate-500'
                    }`}
                  >
                    {language === 'hi-IN' ? plan.subtitleHi : plan.subtitleEn}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Plan Daily Targets Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gradient-to-r from-sky-50 via-teal-50 to-emerald-50 border border-teal-200/70 rounded-2xl p-4">
            <div>
              <div className="text-[11px] font-bold text-teal-800 uppercase">
                Daily Walk Target
              </div>
              <div className="text-base font-black text-slate-900 font-mono tabular-nums">
                {activePlan.dailyTargets.steps}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold text-teal-800 uppercase">
                Hydration Goal
              </div>
              <div className="text-base font-black text-slate-900 font-mono tabular-nums">
                {activePlan.dailyTargets.waterGlasses} Glasses (2.5L)
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold text-teal-800 uppercase">
                Restful Sleep
              </div>
              <div className="text-base font-black text-slate-900 font-mono tabular-nums">
                {activePlan.dailyTargets.sleepHours}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold text-teal-800 uppercase">
                Pranayama & Yoga
              </div>
              <div className="text-base font-black text-slate-900 font-mono tabular-nums">
                {activePlan.dailyTargets.pranayamaMins} mins/day
              </div>
            </div>
          </div>

          {/* Interactive 5-Step Daily Meal & Lifestyle Schedule */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 font-display">
                {language === 'hi-IN'
                  ? 'दैनिक आहार और दिनचर्या समय-सारणी (पूरा होने पर टिक करें)'
                  : 'Daily Indian Meal & Routine Timeline (Tap to mark completed)'}
              </h3>
              <span className="text-xs font-mono font-bold text-teal-700 tabular-nums">
                {completedMealIds.length} of {activePlan.schedule.length} completed
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5">
              {activePlan.schedule.map((item) => {
                const isDone = completedMealIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleMealCompleted(item.id)}
                    className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 ${
                      isDone
                        ? 'bg-emerald-50/90 border-emerald-400 shadow-2xs'
                        : 'bg-white hover:bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-bold text-teal-800 bg-teal-100/80 px-2 py-0.5 rounded-lg tabular-nums">
                          {item.time}
                        </span>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                            isDone
                              ? 'bg-emerald-600 text-white'
                              : 'border border-slate-300 text-transparent'
                          }`}
                        >
                          ✓
                        </span>
                      </div>

                      <div className="text-[11px] font-bold text-slate-500 uppercase">
                        {language === 'hi-IN' ? item.periodHi : item.periodEn}
                      </div>

                      <div className="text-sm font-extrabold text-slate-900 leading-snug">
                        {language === 'hi-IN' ? item.titleHi : item.titleEn}
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">
                        {language === 'hi-IN' ? item.detailsHi : item.detailsEn}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] font-mono text-slate-500 tabular-nums">
                      <span>{item.calories}</span>
                      <span className={isDone ? 'text-emerald-700 font-bold' : 'text-teal-700'}>
                        {isDone ? 'Completed' : 'Tap to log'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 3: DEDICATED USER REGISTER & LOGIN SECTION + ACCOUNT HUB */}
        <section
          id="user-account-section"
          className="bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-xs font-bold text-teal-300">
                <ShieldCheck className="w-4 h-4" />
                <span>Unified Patient, Doctor & Admin Account Center</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-display">
                {user
                  ? `Signed in as ${user.name} (${user.role.toUpperCase()})`
                  : 'Register or Sign In to Save Your Health Guide & Appointments'}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                {user
                  ? 'Your personalized Health Guide Plan, daily vitals score, and voice appointment history are linked to your mobile number.'
                  : 'Create a free Awaaz Patient Account in 10 seconds with your mobile number, or sign in as a Doctor or Admin to manage clinic slots across 11 Madhya Pradesh cities.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {!user ? (
                  <>
                    <button
                      type="button"
                      onClick={() => openAuthModal('REGISTER')}
                      className="px-5 py-3 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm shadow-md transition-all inline-flex items-center gap-2 min-h-[46px]"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Create New User Account (Register)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openAuthModal('LOGIN')}
                      className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs sm:text-sm transition-all inline-flex items-center gap-2 min-h-[46px]"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>User Login (Demo: 9826012345)</span>
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/dashboard"
                      className="px-5 py-3 rounded-2xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold text-xs sm:text-sm transition-all inline-flex items-center gap-2 min-h-[46px]"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>View My Appointments & Profile</span>
                    </Link>
                    <button
                      type="button"
                      onClick={logoutUser}
                      className="px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs sm:text-sm transition-all inline-flex items-center gap-2 min-h-[46px]"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Right 5 cols: Role Portals Summary Card */}
            <div className="lg:col-span-5 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-teal-300">
                Quick Portal Access
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-white">Patient User Account</div>
                    <div className="text-slate-400 font-mono">Demo: 9826012345 / patient123</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAuthModal('LOGIN')}
                    className="px-3 py-1.5 rounded-lg bg-teal-500/20 border border-teal-400/40 text-teal-300 font-bold hover:bg-teal-500/30"
                  >
                    {user ? 'Switch' : 'Login'}
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-white">Doctor Portal (Slot Creator)</div>
                    <div className="text-slate-400 font-mono">Demo: 9826055555 / doctor123</div>
                  </div>
                  <Link
                    to="/doctor"
                    className="px-3 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 font-bold hover:bg-sky-500/30"
                  >
                    Open →
                  </Link>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-white">Admin Approval Console</div>
                    <div className="text-slate-400 font-mono">Demo: 9999900000 / admin123</div>
                  </div>
                  <Link
                    to="/admin"
                    className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-300 font-bold hover:bg-amber-500/30"
                  >
                    Open →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {modalClinic && (
        <BookingModal
          clinic={modalClinic}
          onClose={() => setModalClinic(null)}
          onSuccess={() => {
            setModalClinic(null);
          }}
        />
      )}
    </div>
  );
}
