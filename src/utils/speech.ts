/**
 * Web Speech API wrapper for speaking massage cues in Czech.
 */

export interface VoiceOption {
  name: string;
  lang: string;
  voiceURI: string;
}

let activeUtterance: SpeechSynthesisUtterance | null = null;

/**
 * Gets a lists of all voices available on the client device
 */
export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    return [];
  }
  return window.speechSynthesis.getVoices();
}

/**
 * Finds the best default Czech voice.
 */
export function findBestCzechVoice(): SpeechSynthesisVoice | null {
  const voices = getAvailableVoices();
  // Try to find exact cz
  const czVoice = voices.find(v => v.lang.toLowerCase().includes("cs") || v.lang.toLowerCase().includes("cz"));
  if (czVoice) return czVoice;
  return null;
}

/**
 * Verbalizes Czech text with customizable parameters.
 */
export function speakCzech(
  text: string,
  options: {
    voiceURI?: string;
    rate?: number;
    pitch?: number;
    volume?: number;
  } = {},
  onEnd?: () => void
) {
  try {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      console.warn("Speech synthesis not supported in this browser.");
      if (onEnd) onEnd();
      return;
    }

    // Cancel active speech to avoid pile-ups
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    activeUtterance = utterance;

    // Set voice
    const voices = getAvailableVoices();
    if (options.voiceURI) {
      const selected = voices.find(v => v.voiceURI === options.voiceURI);
      if (selected) utterance.voice = selected;
    } else {
      const bestCz = findBestCzechVoice();
      if (bestCz) utterance.voice = bestCz;
    }

    // Set other settings
    utterance.lang = utterance.voice?.lang || "cs-CZ";
    utterance.rate = options.rate !== undefined ? options.rate : 1.0;
    utterance.pitch = options.pitch !== undefined ? options.pitch : 1.0;
    utterance.volume = options.volume !== undefined ? options.volume : 1.0;

    utterance.onend = () => {
      activeUtterance = null;
      if (onEnd) onEnd();
    };

    utterance.onerror = (e) => {
      console.warn("Speech synthesis error occurred:", e);
      activeUtterance = null;
      if (onEnd) onEnd();
    };

    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.error("Speech synthesis failed to execute:", err);
    if (onEnd) onEnd();
  }
}

/**
 * Stop any currently playing voice announcements.
 */
export function stopSpeaking() {
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
    activeUtterance = null;
  }
}
