export type SupportedLanguage = 'hi-IN' | 'en-IN';

export type ConversationMachineState =
  | 'IDLE'
  | 'LISTENING'
  | 'PROCESSING'
  | 'SPEAKING'
  | 'WAITING_FOR_CONFIRMATION'
  | 'BOOKING'
  | 'BOOKED'
  | 'ERROR';

export interface ISpeechRecognitionProvider {
  isSupported(): boolean;
  startListening(
    language: SupportedLanguage,
    onInterimResult: (transcript: string) => void,
    onFinalResult: (transcript: string) => void,
    onError: (errorMessage: string) => void,
    onEnd: () => void
  ): void;
  stopListening(): void;
}

export interface ITextToSpeechProvider {
  isSupported(): boolean;
  speak(
    text: string,
    language: SupportedLanguage,
    onStart?: () => void,
    onEnd?: () => void,
    onError?: () => void
  ): void;
  stop(): void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export class BrowserSpeechRecognitionProvider implements ISpeechRecognitionProvider {
  private recognition: SpeechRecognitionInstance | null = null;
  private isActive = false;

  private getConstructor(): (new () => SpeechRecognitionInstance) | null {
    if (typeof window === 'undefined') return null;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    return win.SpeechRecognition || win.webkitSpeechRecognition || null;
  }

  isSupported(): boolean {
    return this.getConstructor() !== null;
  }

  startListening(
    language: SupportedLanguage,
    onInterimResult: (transcript: string) => void,
    onFinalResult: (transcript: string) => void,
    onError: (errorMessage: string) => void,
    onEnd: () => void
  ): void {
    const Ctor = this.getConstructor();
    if (!Ctor) {
      onError(
        'Browser speech recognition is not supported in this browser. Please use the voice preset buttons or text input below.'
      );
      return;
    }

    if (this.recognition && this.isActive) {
      try {
        this.recognition.abort();
      } catch {
        // Ignore abort error
      }
    }

    const recognition = new Ctor();
    this.recognition = recognition;
    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    let finalCaptured = '';
    let latestInterim = '';
    let finalEmitted = false;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const res = event.results[i];
        if (res.isFinal) {
          finalCaptured += ' ' + res[0].transcript;
        } else {
          interimTranscript += res[0].transcript;
        }
      }
      if (interimTranscript.trim()) {
        latestInterim = interimTranscript.trim();
        onInterimResult(latestInterim);
      }
      if (finalCaptured.trim() && !finalEmitted) {
        finalEmitted = true;
        onFinalResult(finalCaptured.trim());
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      this.isActive = false;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        onError(
          'Microphone access was denied or blocked by browser permissions. Please allow microphone access or use a quick voice phrase below.'
        );
      } else if (event.error === 'no-speech') {
        onError('No speech was detected. Please tap the microphone and speak clearly.');
      } else if (event.error === 'network') {
        onError('Network error during speech recognition. You can retry or use text input.');
      } else if (event.error !== 'aborted') {
        onError(`Speech recognition error (${event.error}). Please retry or type below.`);
      }
    };

    recognition.onend = () => {
      this.isActive = false;
      // If browser stopped before marking isFinal, submit the captured interim speech
      if (!finalEmitted && (finalCaptured.trim() || latestInterim.trim())) {
        finalEmitted = true;
        onFinalResult((finalCaptured.trim() || latestInterim.trim()));
      }
      onEnd();
    };

    try {
      this.isActive = true;
      recognition.start();
    } catch {
      this.isActive = false;
      onError('Could not start microphone listening. Please try again.');
    }
  }

  stopListening(): void {
    if (this.recognition && this.isActive) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore stop errors
      }
      this.isActive = false;
    }
  }
}

export class BrowserTextToSpeechProvider implements ITextToSpeechProvider {
  private safetyTimer: ReturnType<typeof setTimeout> | null = null;

  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  speak(
    text: string,
    language: SupportedLanguage,
    onStart?: () => void,
    onEnd?: () => void,
    onError?: () => void
  ): void {
    if (this.safetyTimer) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }

    if (!this.isSupported()) {
      onStart?.();
      this.safetyTimer = setTimeout(() => onEnd?.(), 600);
      return;
    }

    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      if (this.safetyTimer) {
        clearTimeout(this.safetyTimer);
        this.safetyTimer = null;
      }
      onEnd?.();
    };

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language;
      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const preferredVoice =
        voices.find((v) => v.lang.toLowerCase() === language.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(language.slice(0, 2).toLowerCase()));
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onstart = () => onStart?.();
      utterance.onend = () => finishOnce();
      utterance.onerror = () => {
        onError?.();
        finishOnce();
      };

      // Safety fallback timeout so state machine NEVER hangs in 'SPEAKING' if browser blocks audio
      const estimatedMs = Math.min(Math.max(text.length * 65, 2200), 10000);
      this.safetyTimer = setTimeout(() => {
        finishOnce();
      }, estimatedMs);

      onStart?.();
      window.speechSynthesis.speak(utterance);
    } catch {
      finishOnce();
    }
  }

  stop(): void {
    if (this.safetyTimer) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
  }
}

export const speechRecognizer: ISpeechRecognitionProvider = new BrowserSpeechRecognitionProvider();
export const speechSynthesizer: ITextToSpeechProvider = new BrowserTextToSpeechProvider();
