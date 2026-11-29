/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AwaazProvider } from './context/AwaazContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { VoiceHomePage } from './pages/VoiceHomePage.tsx';
import { HealthGuideWellnessPage } from './pages/HealthGuideWellnessPage.tsx';
import { ClinicsDiscoveryPage } from './pages/ClinicsDiscoveryPage.tsx';
import { PatientDashboardPage } from './pages/PatientDashboardPage.tsx';
import { DoctorPortalPage } from './pages/DoctorPortalPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';

export default function App() {
  return (
    <BrowserRouter>
      <AwaazProvider>
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
          <Navbar />
          <AuthModal />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<VoiceHomePage />} />
              <Route path="/wellness" element={<HealthGuideWellnessPage />} />
              <Route path="/clinics" element={<ClinicsDiscoveryPage />} />
              <Route path="/dashboard" element={<PatientDashboardPage />} />
              <Route path="/doctor" element={<DoctorPortalPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
            </Routes>
          </main>
          <footer className="border-t border-teal-100 bg-white/90 backdrop-blur-md py-6 px-6 mt-12">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
              <div>
                <span className="font-bold text-slate-800">Awaaz</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>Speak. Find. Book. Voice-First AI Health & Wellness Super App (Demo Prototype)</span>
              </div>
              <div>
                <span>Not a medical diagnostic service · Emergency Helpline: 108 / 112</span>
              </div>
            </div>
          </footer>
        </div>
      </AwaazProvider>
    </BrowserRouter>
  );
}
