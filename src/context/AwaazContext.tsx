import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { SupportedLanguage } from '../voice/speechProviders.ts';
import {
  awaazApi,
  setAuthToken,
  ClinicInfo,
  AppointmentInfo,
} from '../services/api.ts';

export interface AuthUser {
  id: string;
  name: string;
  phone: string;
  role: 'patient' | 'doctor' | 'admin';
  doctorId?: string;
  preferredLanguage: SupportedLanguage;
}

export interface VoiceHistoryTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  language: SupportedLanguage;
}

interface AwaazContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  user: AuthUser | null;
  loginUser: (token: string, user: AuthUser) => void;
  logoutUser: () => void;
  isAuthModalOpen: boolean;
  openAuthModal: (initialTab?: 'LOGIN' | 'REGISTER') => void;
  closeAuthModal: () => void;
  authModalInitialTab: 'LOGIN' | 'REGISTER';
  clinics: ClinicInfo[];
  appointments: AppointmentInfo[];
  loadingClinics: boolean;
  refreshClinics: (filters?: {
    city?: string;
    locality?: string;
    specialization?: string;
    search?: string;
  }) => Promise<void>;
  refreshAppointments: (phone?: string) => Promise<void>;
  voiceHistory: VoiceHistoryTurn[];
  saveHistoryEnabled: boolean;
  setSaveHistoryEnabled: (enabled: boolean) => void;
  appendVoiceTurn: (role: 'user' | 'assistant', text: string, lang?: SupportedLanguage) => void;
  clearVoiceHistory: () => void;
}

const AwaazContext = createContext<AwaazContextValue | undefined>(undefined);

const STORAGE_TOKEN_KEY = 'awaaz_auth_token';
const STORAGE_USER_KEY = 'awaaz_auth_user';

export function AwaazProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<SupportedLanguage>('hi-IN');
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const savedToken = localStorage.getItem(STORAGE_TOKEN_KEY);
      const savedUser = localStorage.getItem(STORAGE_USER_KEY);
      if (savedToken && savedUser) {
        setAuthToken(savedToken);
        return JSON.parse(savedUser) as AuthUser;
      }
    } catch {
      // Ignore storage errors
    }
    return null;
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalInitialTab, setAuthModalInitialTab] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [clinics, setClinics] = useState<ClinicInfo[]>([]);
  const [appointments, setAppointments] = useState<AppointmentInfo[]>([]);
  const [loadingClinics, setLoadingClinics] = useState<boolean>(true);
  const [saveHistoryEnabled, setSaveHistoryEnabled] = useState<boolean>(true);
  const [voiceHistory, setVoiceHistory] = useState<VoiceHistoryTurn[]>([
    {
      id: 'welcome-turn',
      role: 'assistant',
      text: 'नमस्ते! मैं आवाज़ (Awaaz) हूँ, आपका एआई स्वास्थ्य और वेलनेस सुपर ऐप। डॉक्टर अपॉइंटमेंट या हेल्थ गाइड के लिए माइक दबाएं और बोलें।',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      language: 'hi-IN',
    },
  ]);

  const openAuthModal = useCallback((initialTab: 'LOGIN' | 'REGISTER' = 'LOGIN') => {
    setAuthModalInitialTab(initialTab);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const refreshClinics = useCallback(
    async (filters?: {
      city?: string;
      locality?: string;
      specialization?: string;
      search?: string;
    }) => {
      setLoadingClinics(true);
      try {
        const list = await awaazApi.fetchClinics(filters);
        setClinics(list);
      } catch (err) {
        console.error('Error loading clinics:', err);
      } finally {
        setLoadingClinics(false);
      }
    },
    []
  );

  const refreshAppointments = useCallback(
    async (phone?: string) => {
      try {
        const list = await awaazApi.fetchMyAppointments(phone || user?.phone);
        setAppointments(list);
      } catch (err) {
        console.error('Error loading appointments:', err);
      }
    },
    [user?.phone]
  );

  useEffect(() => {
    refreshClinics();
    refreshAppointments();
  }, [refreshClinics, refreshAppointments]);

  const loginUser = useCallback((token: string, loggedInUser: AuthUser) => {
    setAuthToken(token);
    setUser(loggedInUser);
    try {
      localStorage.setItem(STORAGE_TOKEN_KEY, token);
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(loggedInUser));
    } catch {
      // Ignore storage errors
    }
    if (loggedInUser.preferredLanguage) {
      setLanguage(loggedInUser.preferredLanguage);
    }
  }, []);

  const logoutUser = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_TOKEN_KEY);
      localStorage.removeItem(STORAGE_USER_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const appendVoiceTurn = useCallback(
    (role: 'user' | 'assistant', text: string, lang?: SupportedLanguage) => {
      const turn: VoiceHistoryTurn = {
        id: `turn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role,
        text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        language: lang || language,
      };
      setVoiceHistory((prev) => [...prev, turn]);
    },
    [language]
  );

  const clearVoiceHistory = useCallback(() => {
    setVoiceHistory([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        text:
          language === 'hi-IN'
            ? 'नमस्ते! मैं आवाज़ हूँ। डॉक्टर का अपॉइंटमेंट बुक करने के लिए माइक दबाएं और बोलें।'
            : 'Namaste! I am Awaaz. Tap the microphone button and speak to book your doctor appointment.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        language,
      },
    ]);
  }, [language]);

  return (
    <AwaazContext.Provider
      value={{
        language,
        setLanguage,
        user,
        loginUser,
        logoutUser,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        authModalInitialTab,
        clinics,
        appointments,
        loadingClinics,
        refreshClinics,
        refreshAppointments,
        voiceHistory,
        saveHistoryEnabled,
        setSaveHistoryEnabled,
        appendVoiceTurn,
        clearVoiceHistory,
      }}
    >
      {children}
    </AwaazContext.Provider>
  );
}

export function useAwaaz() {
  const ctx = useContext(AwaazContext);
  if (!ctx) {
    throw new Error('useAwaaz must be used inside AwaazProvider');
  }
  return ctx;
}
