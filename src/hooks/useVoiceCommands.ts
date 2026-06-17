import { useEffect, useRef, useState } from "react";

interface VoiceCallbacks {
  onPause: () => void;
  onResume: () => void;
  onNext: () => void;
  onPrev: () => void;
  onRepeat: () => void;
}

export function useVoiceCommands(callbacks: VoiceCallbacks) {
  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [lastCommand, setLastCommand] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const callbacksRef = useRef<VoiceCallbacks>(callbacks);
  const manualStopRef = useRef(false);

  // Keep callback references updated to avoid closures capture stale state
  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      setIsSupported(true);
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = "cs-CZ";

      rec.onstart = () => {
        setIsListening(true);
        setError(null);
      };

      rec.onend = () => {
        setIsListening(false);
        // Auto-restart if we didn't stop it manually
        if (!manualStopRef.current && recognitionRef.current) {
          try {
            recognitionRef.current.start();
          } catch (e) {
            console.warn("Speech recognition fail to restart:", e);
          }
        }
      };

      rec.onerror = (event: any) => {
        console.warn("Speech recognition error:", event.error);
        if (event.error === "not-allowed") {
          setError("Přístup k mikrofonu byl odmítnut. Povolte mikrofon pro hlasové ovládání.");
          setIsListening(false);
          manualStopRef.current = true;
        } else {
          setError(`Chyba hlasového ovládání: ${event.error}`);
        }
      };

      rec.onresult = (event: any) => {
        const resultIndex = event.resultIndex;
        const transcript = event.results[resultIndex][0].transcript.trim().toLowerCase();
        
        console.log("Speech recognition heard Czech transcript:", transcript);
        setLastCommand(transcript);

        // Map transcripts to actions (with flexibility for common Czech phrases)
        if (
          transcript.includes("pauza") ||
          transcript.includes("stůj") ||
          transcript.includes("zastav") ||
          transcript.includes("zastavit") ||
          transcript.includes("stop")
        ) {
          callbacksRef.current.onPause();
        } else if (
          transcript.includes("pokračovat") ||
          transcript.includes("pokračuj") ||
          transcript.includes("start") ||
          transcript.includes("hraj") ||
          transcript.includes("spustit") ||
          transcript.includes("pustit")
        ) {
          callbacksRef.current.onResume();
        } else if (
          transcript.includes("další") ||
          transcript.includes("dál") ||
          transcript.includes("přeskoč") ||
          transcript.includes("přeskočit") ||
          transcript.includes("další krok")
        ) {
          callbacksRef.current.onNext();
        } else if (
          transcript.includes("zpět") ||
          transcript.includes("vzad") ||
          transcript.includes("předchozí") ||
          transcript.includes("minulý")
        ) {
          callbacksRef.current.onPrev();
        } else if (
          transcript.includes("opakovat") ||
          transcript.includes("opakuj") ||
          transcript.includes("cože") ||
          transcript.includes("znovu")
        ) {
          callbacksRef.current.onRepeat();
        }
      };

      recognitionRef.current = rec;
    } else {
      setIsSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        manualStopRef.current = true;
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, []);

  const startListening = () => {
    if (!isSupported || !recognitionRef.current) return;
    manualStopRef.current = false;
    try {
      recognitionRef.current.start();
    } catch (e) {
      console.warn("Already listening or failed to trigger:", e);
    }
  };

  const stopListening = () => {
    if (!recognitionRef.current) return;
    manualStopRef.current = true;
    try {
      recognitionRef.current.stop();
    } catch (e) {}
    setIsListening(false);
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  return {
    isSupported,
    isListening,
    lastCommand,
    error,
    startListening,
    stopListening,
    toggleListening,
    setError,
  };
}
