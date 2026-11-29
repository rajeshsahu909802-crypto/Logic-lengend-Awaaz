# Awaaz – Voice-First AI Healthcare Assistant

**Tagline:** *"Awaaz – Speak. Find. Book."*

Awaaz is a multilingual, voice-first healthcare appointment booking application built for India. It enables elderly users, rural families, and working professionals to discover nearby clinics and reserve doctor appointments simply by speaking in **Hindi (`hi-IN`)**, **English (`en-IN`)**, or **Hinglish**.

---

## Key Features

1. **Voice-First Conversational State Machine**:
   - Full state lifecycle: `IDLE` → `LISTENING` → `PROCESSING` → `SPEAKING` → `WAITING_FOR_CONFIRMATION` → `BOOKING` → `BOOKED` (with `ERROR` and retry states).
   - Provider-independent Speech Recognition (`Web Speech API`) and Text-to-Speech (`SpeechSynthesis API`) interfaces designed for plug-and-play extension with Whisper or Indic speech services.
2. **Server-Side Gemini AI + Deterministic Fallback Engine**:
   - Powered by `@google/genai` on the backend (`/api/ai/conversation` & `/api/voice/intent`).
   - Automatically falls back to a deterministic Hindi/English/Hinglish intent parser when `GEMINI_API_KEY` is not configured.
   - Clarifies ambiguous times (e.g., *"Book appointment at six"* → *"Do you mean 6 AM or 6 PM?"*) and detects emergency symptoms (directing users to 108/112 emergency services).
3. **Clinic & Doctor Discovery (DEMO Mode)**:
   - Pre-seeded with 6 clearly labelled **DEMO** clinics across Indore, Bhopal, and Ujjain.
   - Search and filter by specialization, city, and locality with real-time slot availability comparison.
4. **Atomic Appointment Reservation**:
   - Prevents double booking via atomic slot locking on the server.
   - Booking confirmation is spoken and displayed only after the database confirms the slot reservation.
5. **Patient & Admin Dashboards**:
   - Patient Dashboard with upcoming/past appointments, one-click cancellation, language preference, and privacy-controlled voice interaction transcript history.
   - Role-based Admin Console with first-run admin account claim/setup or `ADMIN_PASSCODE` support to manage clinics, doctors, time slots, and bookings.

---

## Quick Start Instructions

### 1. Optional: Start Local MongoDB with Docker
```bash
docker compose up -d
```
*(Note: If local MongoDB is not running, Awaaz automatically uses its embedded persistent JSON database engine with atomic slot locking so the application runs immediately out of the box.)*

### 2. Install Dependencies & Run
```bash
npm install
npm run dev
```
The full-stack server and Vite frontend will start on `http://localhost:3000`.

---

## Sample Demo Credentials

- **Demo Patient Account**:
  - **Mobile Number**: `9826012345`
  - **Password**: `patient123`
- **Admin Console Access**:
  - On first visit to the **Admin** tab, use the inline **First-Run Admin Setup** form to claim your administrator account with your chosen mobile number and password, or set `ADMIN_PASSCODE` in your environment secrets.
