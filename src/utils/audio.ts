/**
 * Web Audio API synthesizer for therapeutic spa ambience and transition bells
 * Now supports both high-quality procedural digital synthesis and real recorded streaming audio tracks.
 */

let audioCtx: AudioContext | null = null;

export interface MusicTrack {
  id: string;
  name: string;
  desc: string;
  url?: string;
  type: "procedural" | "stream";
}

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: "procedural",
    name: "Lázeňský chrám (Procedurální)",
    desc: "Tibetské mísy, pomalu tekoucí akordy a jemná pentatonická harfa",
    type: "procedural"
  },
  {
    id: "ocean",
    name: "Léčivý oceán (Procedurální)",
    desc: "Autentický, teplý šum mořského příboje dýchající v pomalém rytmu rituálu",
    type: "procedural"
  },
  {
    id: "forest",
    name: "Lesní řeka a kytara (Skladba)",
    desc: "Uklidňující akustická kytara doprovázená šuměním tekoucího lesního potoka",
    url: "https://assets.mixkit.co/music/preview/mixkit-forest-river-reverie-1215.mp3",
    type: "stream"
  },
  {
    id: "dream",
    name: "Hluboké kosmické snění (Plochy)",
    desc: "Hřejivé hluboké syntezátorové mraky pro snížení svalového napětí",
    url: "https://assets.mixkit.co/music/preview/mixkit-dreaming-deeply-1153.mp3",
    type: "stream"
  }
];

let activeTrackId: string = "procedural";

// Global HTML Audio reference for streamed files
let streamAudioElement: HTMLAudioElement | null = null;

// Global node reference for procedural synthesis
let ambientDroneNode: {
  osc1: OscillatorNode;
  osc2: OscillatorNode;
  osc3: OscillatorNode;
  osc4?: OscillatorNode;
  noiseSource?: AudioBufferSourceNode;
  filter: BiquadFilterNode;
  gainNode: GainNode;
  lfo: OscillatorNode;
  intervalId?: any;
  chordIntervalId?: any;
  activeNotes: Set<{ osc: OscillatorNode; gain: GainNode }>;
} | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Plays a soft, beautiful crystal chime to signal transition steps.
 */
export function playChime() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    // Peaceful major pentatonic warm chime frequencies (E major)
    const freqs = [329.63, 493.88, 659.25, 987.77];
    const gains = [0.35, 0.25, 0.15, 0.08];

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0, now);
    // Luxurious velvet-soft attack (285ms)
    masterGain.gain.linearRampToValueAtTime(0.18, now + 0.28);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 2.5);

    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq + (Math.random() * 0.4 - 0.2), now); // tiny detune
      oscGain.gain.setValueAtTime(gains[idx], now);

      osc.connect(oscGain);
      oscGain.connect(filter);
      
      osc.start(now);
      osc.stop(now + 4);
    });

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);
  } catch (err) {
    console.warn("Failed to play chime:", err);
  }
}

// Pentatonic scale in E Major for safe, peaceful procedural music walks
const PENTATONIC_SCALE = [
  164.81, // E3
  207.65, // G#3
  246.94, // B3
  329.63, // E4
  369.99, // F#4
  415.30, // G#4
  493.88, // B4
  554.37, // C#5
  659.25, // E5
  739.99, // F#5
  830.61, // G#5
  987.77,  // B5
  1108.73 // C#6
];

// Helper to synthesize a deep natural wave of brown noise (perfect for wind/water simulation)
function createBrownNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const bufferSize = sampleRate * 10; // 10s loop of texture
  const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
  const data = buffer.getChannelData(0);
  
  let lastOut = 0.0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    // Lowpass filter approximation to produce brown noise from white noise
    data[i] = (lastOut + (0.025 * white)) / 1.025;
    lastOut = data[i];
    data[i] *= 4.5; // Gain compensation
  }
  return buffer;
}

/**
 * Starts the selected ambient music track.
 * Handles both streaming raw mp3 tracks and custom low-level audio synthesis.
 */
export function startAmbientDrone(trackId: string = "procedural", volume: number = 0.15) {
  try {
    // 1. Clean up currently running audio to prevent intersections
    stopAmbientDrone();
    activeTrackId = trackId;

    const track = MUSIC_TRACKS.find(t => t.id === trackId) || MUSIC_TRACKS[0];

    // --- CASE A: Streaming Music Web Link ---
    if (track.type === "stream" && track.url) {
      streamAudioElement = new Audio(track.url);
      streamAudioElement.loop = true;
      streamAudioElement.volume = volume;
      
      // Let's ensure it handles playbacks beautifully on mobile frames
      streamAudioElement.play().catch(e => {
        console.warn("Autoplay was blocked or Stream error:", e);
      });
      return;
    }

    // --- CASE B: Procedural Synthesized Ambience ---
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(volume, now + 2.5); // Warm, ultra-slow fade-in

    if (trackId === "ocean") {
      // Warm deep brown noise generator
      const noiseBuffer = createBrownNoiseBuffer(ctx);
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      // Filter to emulate heavy water bodies
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(140, now);
      filter.Q.setValueAtTime(1.5, now);

      // Waves LFO rolling slowly (8 second wave cycle)
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(0.12, now); // 0.12 Hz is ~8.3 seconds per wave breath

      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(55, now); // sweep filter frequency by 55Hz

      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      noiseSource.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);

      noiseSource.start(now);
      lfo.start(now);

      // Dummy oscillators to satisfy type contract on teardown
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const osc3 = ctx.createOscillator();

      ambientDroneNode = {
        osc1, osc2, osc3, noiseSource, filter, gainNode, lfo,
        activeNotes: new Set()
      };
      return;
    }

    // Default: 'procedural' (Tibet Temples & Pentatonic Harp)
    // Create rich pads mapping chord progressions Emaj9 -> Amaj9 -> C#m7 -> Bsus4
    const chords = [
      [82.41, 164.81, 207.65, 246.94], // Emaj (E2, E3, G#3, B3)
      [110.00, 220.00, 277.18, 329.63], // Amaj (A2, A3, C#4, E4)
      [65.41, 130.81, 164.81, 246.94], // C#min (C#2, C#3, E3, B3)
      [73.42, 146.83, 185.00, 246.94]  // Bsus4 (B2, B3, F#3, B3)
    ];
    let chordIndex = 0;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc3 = ctx.createOscillator();
    const osc4 = ctx.createOscillator();

    osc1.type = "triangle";
    osc2.type = "triangle";
    osc3.type = "triangle";
    osc4.type = "triangle";

    // Initialize with first chord
    const firstChord = chords[0];
    osc1.frequency.setValueAtTime(firstChord[0], now);
    osc2.frequency.setValueAtTime(firstChord[1], now);
    osc3.frequency.setValueAtTime(firstChord[2], now);
    osc4.frequency.setValueAtTime(firstChord[3], now);

    // Warm soft filter with breathing dynamics
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(160, now);
    filter.Q.setValueAtTime(2.2, now);

    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(0.08, now); // Slow 12-second inhale/exhale cycle

    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(45, now);

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    osc1.connect(filter);
    osc2.connect(filter);
    osc3.connect(filter);
    osc4.connect(filter);
    filter.connect(gainNode);

    // Add a ultra-soft ocean wave simulator layered inside the music to enrich it
    const noiseBuffer = createBrownNoiseBuffer(ctx);
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "lowpass";
    noiseFilter.frequency.setValueAtTime(110, now);
    
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.08, now); // very subtle background volume

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(gainNode);

    gainNode.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    osc4.start(now);
    lfo.start(now);
    noiseSource.start(now);

    // Seamless chord transition mechanism
    const chordIntervalId = setInterval(() => {
      if (!ambientDroneNode) return;
      chordIndex = (chordIndex + 1) % chords.length;
      const targetChord = chords[chordIndex];
      const transitionTime = ctx.currentTime;
      
      // Let chords blend smoothly like water over 5 seconds
      osc1.frequency.exponentialRampToValueAtTime(targetChord[0], transitionTime + 5.0);
      osc2.frequency.exponentialRampToValueAtTime(targetChord[1], transitionTime + 5.0);
      osc3.frequency.exponentialRampToValueAtTime(targetChord[2], transitionTime + 5.0);
      osc4.frequency.exponentialRampToValueAtTime(targetChord[3], transitionTime + 5.0);
    }, 16000);

    const activeNotes = new Set<{ osc: OscillatorNode; gain: GainNode }>();

    // Soft-strike crystalline droplets
    const playMelodyNote = (freq: number, delayMs = 0, isEcho = false) => {
      if (!ambientDroneNode) return;
      const schedTime = ctx.currentTime + (delayMs / 1000);

      const noteOsc = ctx.createOscillator();
      const noteGain = ctx.createGain();

      noteOsc.type = "sine";
      noteOsc.frequency.setValueAtTime(freq, schedTime);

      noteGain.gain.setValueAtTime(0, schedTime);
      const notePeak = isEcho ? 0.012 : 0.035;
      noteGain.gain.linearRampToValueAtTime(notePeak, schedTime + 0.6); // slow soft chime strike
      noteGain.gain.exponentialRampToValueAtTime(0.0001, schedTime + 4.2);

      noteOsc.connect(noteGain);
      noteGain.connect(gainNode);

      noteOsc.start(schedTime);
      noteOsc.stop(schedTime + 4.8);

      const noteObj = { osc: noteOsc, gain: noteGain };
      activeNotes.add(noteObj);

      setTimeout(() => {
        try {
          noteOsc.disconnect();
          noteGain.disconnect();
        } catch (e) {}
        if (ambientDroneNode) {
          ambientDroneNode.activeNotes.delete(noteObj);
        }
      }, delayMs + 5200);
    };

    let lastScaleIndex = 4;
    const triggerNextProceduralNote = () => {
      const steps = [-2, -1, 0, 1, 2, 3, -3];
      const randomStep = steps[Math.floor(Math.random() * steps.length)];
      let nextIndex = lastScaleIndex + randomStep;
      if (nextIndex < 1) nextIndex = 2;
      if (nextIndex >= PENTATONIC_SCALE.length) nextIndex = PENTATONIC_SCALE.length - 2;
      lastScaleIndex = nextIndex;

      const freq = PENTATONIC_SCALE[nextIndex];
      // Core note
      playMelodyNote(freq, 0, false);

      // Stereo echo delay simulation
      if (Math.random() > 0.3) {
        const echoFreq = nextIndex + 1 < PENTATONIC_SCALE.length ? PENTATONIC_SCALE[nextIndex + 1] : freq;
        playMelodyNote(echoFreq, 650, true);
      }
    };

    // Begin sequence
    triggerNextProceduralNote();
    const intervalId = setInterval(triggerNextProceduralNote, 4200);

    ambientDroneNode = {
      osc1, osc2, osc3, osc4, noiseSource, filter, gainNode, lfo,
      intervalId, chordIntervalId, activeNotes
    };
  } catch (err) {
    console.warn("Failed to start ambient audio:", err);
  }
}

/**
 * Stops any active background audio tracks with a comfortable, slow fade-out.
 */
export function stopAmbientDrone() {
  try {
    // Teardown streaming audio
    if (streamAudioElement) {
      try {
        streamAudioElement.pause();
        streamAudioElement = null;
      } catch (e) {}
    }

    // Teardown procedural synthesizer
    if (!ambientDroneNode) return;
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    const nodes = ambientDroneNode;
    ambientDroneNode = null;

    if (nodes.intervalId) clearInterval(nodes.intervalId);
    if (nodes.chordIntervalId) clearInterval(nodes.chordIntervalId);

    // Softly fade master node
    nodes.gainNode.gain.setValueAtTime(nodes.gainNode.gain.value, now);
    nodes.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

    nodes.activeNotes.forEach((note) => {
      try {
        note.gain.gain.setValueAtTime(note.gain.gain.value, now);
        note.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
        setTimeout(() => {
          try {
            note.osc.stop();
            note.osc.disconnect();
            note.gain.disconnect();
          } catch (e) {}
        }, 1000);
      } catch (e) {}
    });

    setTimeout(() => {
      try {
        nodes.osc1.stop();
        nodes.osc2.stop();
        nodes.osc3.stop();
        if (nodes.osc4) nodes.osc4.stop();
        nodes.lfo.stop();
        if (nodes.noiseSource) nodes.noiseSource.stop();

        nodes.osc1.disconnect();
        nodes.osc2.disconnect();
        nodes.osc3.disconnect();
        if (nodes.osc4) nodes.osc4.disconnect();
        nodes.lfo.disconnect();
        if (nodes.noiseSource) nodes.noiseSource.disconnect();
        nodes.filter.disconnect();
        nodes.gainNode.disconnect();
      } catch (e) {}
    }, 1800);
  } catch (err) {
    console.warn("Error stopping background music:", err);
  }
}

/**
 * Updates the volume level of the track dynamically.
 */
export function setAmbientVolume(volume: number) {
  if (streamAudioElement) {
    streamAudioElement.volume = volume;
  }
  if (ambientDroneNode && audioCtx) {
    const now = audioCtx.currentTime;
    ambientDroneNode.gainNode.gain.setValueAtTime(ambientDroneNode.gainNode.gain.value, now);
    ambientDroneNode.gainNode.gain.linearRampToValueAtTime(volume, now + 0.4);
  }
}
