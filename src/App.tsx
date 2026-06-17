import { useState, useEffect, useRef } from "react";
import { 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Volume2, 
  VolumeX, 
  Mic, 
  MicOff, 
  RotateCcw, 
  Clock, 
  Sliders, 
  Sparkles, 
  BookOpen, 
  Check, 
  Trash2, 
  ArrowUp, 
  ArrowDown, 
  HelpCircle, 
  Activity, 
  Info,
  ChevronRight,
  Heart
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { MASSAGE_ROUTINES, Routine } from "./data/routines";
import { playChime } from "./utils/audio";
import { speakCzech, getAvailableVoices, findBestCzechVoice, stopSpeaking } from "./utils/speech";
import { useVoiceCommands } from "./hooks/useVoiceCommands";

// Structure for the flattened session steps
interface SessionStep {
  routineId: string;
  routineName: string;
  stepId: number;
  stepName: string;
  stepTip?: string;
  durationSeconds: number;
  overallIndex: number;
}

// Active planning item
interface ActivePlanItem {
  routineId: string;
  durationMin: number;
}

export const PAIRED_ROUTINES: Record<string, { label1: string; label2: string; labelCzech: string }> = {
  zada: { label1: "Záda (Levá polovina)", label2: "Záda (Pravá polovina)", labelCzech: "Párová partie (2x polovina zad)" },
  hyzde: { label1: "Hýždě (Levá polovina)", label2: "Hýždě (Pravá polovina)", labelCzech: "Párová partie (2x polovina hýždí)" },
  leg_back: { label1: "Zadní strana nohy (Levá)", label2: "Zadní strana nohy (Pravá)", labelCzech: "Párová strana (2x dolní končetina zezadu)" },
  leg_front: { label1: "Přední strana nohy (Levá)", label2: "Přední strana nohy (Pravá)", labelCzech: "Párová strana (2x dolní končetina zepředu)" },
  arm: { label1: "Horní končetina (Levá)", label2: "Horní končetina (Pravá)", labelCzech: "Párová strana (2x horní končetina)" },
  hrudnik: { label1: "Hrudník (Levá polovina)", label2: "Hrudník (Pravá polovina)", labelCzech: "Párová partie (2x polovina hrudníku)" },
};

export const applyTotalDurationAllocation = (totalMins: number, currentPlan: ActivePlanItem[]) => {
  if (currentPlan.length === 0) return currentPlan;
  
  // Implicit target ratio percentages for each routine (from user request)
  // Adjusted: matching precisely the new optimized percentage partition to support extremities/arms and legs
  const ROUTINE_RATIOS: Record<string, number> = {
    zada: 14.0,
    hyzde: 4.7,
    leg_back: 16.9,
    leg_front: 15.7,
    hrudnik: 7.6,
    bricho: 5.9,
    arm: 23.7,
    sije: 11.4,
  };

  // Total ratio weight of active routines
  const activeWeights = currentPlan.map(item => {
    return ROUTINE_RATIOS[item.routineId] || 10.0;
  });
  
  const sumOfWeights = activeWeights.reduce((sum, w) => sum + w, 0);
  if (sumOfWeights === 0) return currentPlan;
  
  // Distribute proportionally
  let allocatedSum = 0;
  const updatedPlan = currentPlan.map((item, idx) => {
    const weight = activeWeights[idx];
    const proportionalMins = (weight / sumOfWeights) * totalMins;
    
    // Minimum 2 minutes so each side of paired parts gets at least 1 minute
    let val = Math.round(proportionalMins);
    if (val < 2) val = 2;
    
    allocatedSum += val;
    return { ...item, durationMin: val };
  });
  
  // Adjust simple rounding remainder if there is any difference
  let diff = totalMins - allocatedSum;
  if (diff !== 0 && updatedPlan.length > 0) {
    const step = diff > 0 ? 1 : -1;
    const limit = Math.abs(diff);
    // Sort indices by default weight to adjust larger parts first
    const sortedIndices = updatedPlan
      .map((item, i) => ({ index: i, weight: activeWeights[i] }))
      .sort((a, b) => b.weight - a.weight)
      .map(o => o.index);

    for (let i = 0; i < limit; i++) {
      const idxToUpdate = sortedIndices[i % sortedIndices.length];
      const newVal = updatedPlan[idxToUpdate].durationMin + step;
      if (newVal >= 2) {
        updatedPlan[idxToUpdate].durationMin = newVal;
      }
    }
  }
  
  return updatedPlan;
};

export default function App() {
  // --- APPLICATION STATES ---
  const [activePlan, setActivePlan] = useState<ActivePlanItem[]>([
    { routineId: "zada", durationMin: 8 },
    { routineId: "hyzde", durationMin: 3 },
    { routineId: "leg_back", durationMin: 10 },
    { routineId: "leg_front", durationMin: 9 },
    { routineId: "hrudnik", durationMin: 5 },
    { routineId: "bricho", durationMin: 4 },
    { routineId: "arm", durationMin: 14 },
    { routineId: "sije", durationMin: 7 }
  ]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  
  // Tracking indexes for playing active session
  const [sessionSteps, setSessionSteps] = useState<SessionStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [stepSecondsRemaining, setStepSecondsRemaining] = useState(0);

  // Speech settings
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>("");
  const [speechRate, setSpeechRate] = useState<number>(0.95); // Slightly slower for pleasant relaxation read
  const [speechVolume, setSpeechVolume] = useState<number>(1.0);
  const [speechPitch, setSpeechPitch] = useState<number>(1.0);
  const [warnBeforeEnd, setWarnBeforeEnd] = useState<boolean>(true); // 5s preview warning
  const [includeTips, setIncludeTips] = useState<boolean>(true);
  const [showVoiceHelp, setShowVoiceHelp] = useState<boolean>(false);

  // Voice command status
  const [voiceControlEnabled, setVoiceControlEnabled] = useState<boolean>(true);
  const [pausedForNewPart, setPausedForNewPart] = useState<boolean>(false);

  // Visual helper
  const [selectedPreviewRoutineId, setSelectedPreviewRoutineId] = useState<string>("zada");
  const [lastAnnouncedIndex, setLastAnnouncedIndex] = useState<number>(-1);
  const [lastWarnedStepIndex, setLastWarnedStepIndex] = useState<number>(-1);
  const [isIntroSpeaking, setIsIntroSpeaking] = useState<boolean>(false);
  const [showScrollTopBtn, setShowScrollTopBtn] = useState(false);

  // --- AUDIO & SPEECH LOOPS AND VOICE CHANGES ---
  useEffect(() => {
    const handleLoadVoices = () => {
      const list = getAvailableVoices();
      setVoices(list);
      const best = findBestCzechVoice();
      if (best && !selectedVoiceURI) {
        setSelectedVoiceURI(best.voiceURI);
      }
    };
    handleLoadVoices();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = handleLoadVoices;
    }
  }, []);

  // --- TIMING COUNTER ENGINE ---
  useEffect(() => {
    if (!isPlaying || isPaused || isIntroSpeaking) return;

    const interval = handleTimerTick();
    return () => clearInterval(interval);
  }, [isPlaying, isPaused, isIntroSpeaking, currentStepIndex]);

  // Handle the single timer tick increments
  const handleTimerTick = () => {
    return setInterval(() => {
      setStepSecondsRemaining((prev) => {
        if (prev <= 1) {
          // Current step is completed! Go to the next
          setTimeout(() => {
            handleStepCompleted();
          }, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Monitor seconds remaining to stop countdown and introduce the next hmat exactly 5 seconds before completion
  useEffect(() => {
    if (isPlaying && !isPaused && !isIntroSpeaking && stepSecondsRemaining === 5 && warnBeforeEnd) {
      triggerPreTransitionWarning();
    }
  }, [stepSecondsRemaining, isPlaying, isPaused, isIntroSpeaking, warnBeforeEnd]);

  // Trigger pre-transition warning
  const triggerPreTransitionWarning = () => {
    if (lastWarnedStepIndex === currentStepIndex) return;

    if (warnBeforeEnd && currentStepIndex + 1 < sessionSteps.length) {
      setLastWarnedStepIndex(currentStepIndex);
      const nextStep = sessionSteps[currentStepIndex + 1];
      const currentStep = sessionSteps[currentStepIndex];
      
      let isNextPartNew = false;
      if (currentStep && nextStep) {
        if (currentStep.routineId !== nextStep.routineId) {
          isNextPartNew = true;
        } else if (currentStep.routineName !== nextStep.routineName) {
          isNextPartNew = true;
          if (currentStep.routineId === "sije") {
            isNextPartNew = false;
          } else if (currentStep.routineId === "zada") {
            const isBackCelkemTransition =
              currentStep.routineName === "Záda (Celkem)" ||
              nextStep.routineName === "Záda (Celkem)";
            if (isBackCelkemTransition) {
              isNextPartNew = false;
            }
          } else if (currentStep.routineId === "hrudnik") {
            const isChestCelkemTransition =
              currentStep.routineName === "Hrudník (Celkem)" ||
              nextStep.routineName === "Hrudník (Celkem)";
            if (isChestCelkemTransition) {
              isNextPartNew = false;
            }
          }
        }
      }
      
      let announcement = "";
      if (isNextPartNew) {
        announcement = `Následuje ${nextStep.routineName}, ${nextStep.stepName}.`;
      } else {
        announcement = `Následuje ${nextStep.stepName}.`;
      }

      setIsIntroSpeaking(true);
      speakCzech(announcement, {
        voiceURI: selectedVoiceURI,
        rate: speechRate,
        pitch: speechPitch,
        volume: speechVolume * 0.95
      }, () => {
        setIsIntroSpeaking(false);
      });
    }
  };

  // Process natural completion of the active step
  const handleStepCompleted = () => {
    if (currentStepIndex + 1 < sessionSteps.length) {
      const nextStep = sessionSteps[currentStepIndex + 1];
      const currentStep = sessionSteps[currentStepIndex];
      
      let isNextPartNew = false;
      if (currentStep && nextStep) {
        if (currentStep.routineId !== nextStep.routineId) {
          // Different major routine/partie - always stop the timer and wait for cue!
          isNextPartNew = true;
        } else if (currentStep.routineName !== nextStep.routineName) {
          // Same routine, but different internal part/side labels
          isNextPartNew = true;
          if (currentStep.routineId === "sije") {
            // Rapid left/right transitions in sije - do not pause
            isNextPartNew = false;
          } else if (currentStep.routineId === "zada") {
            // "záda: u sestavy Záda (Celkem) - nezastavuj a plynule pokračuj"
            const isBackCelkemTransition =
              currentStep.routineName === "Záda (Celkem)" ||
              nextStep.routineName === "Záda (Celkem)";
            if (isBackCelkemTransition) {
              isNextPartNew = false;
            }
          } else if (currentStep.routineId === "hrudnik") {
            const isChestCelkemTransition =
              currentStep.routineName === "Hrudník (Celkem)" ||
              nextStep.routineName === "Hrudník (Celkem)";
            if (isChestCelkemTransition) {
              isNextPartNew = false;
            }
          }
        }
      }

      if (isNextPartNew) {
        // Automatically pause the session on finishing a routine/partie
        setIsPaused(true);
        setPausedForNewPart(true);
        // Load the new step index, but don't resume timer yet (isPaused is true)
        executeGoToStep(currentStepIndex + 1, { isAutomatic: true });

        // Inform the user that the partition's routine is completed, and prompt for next voice cue
        const announcement = `Sestava pro partii ${currentStep.routineName} byla dokončena. Pro pokračování na partii ${nextStep.routineName} vydejte hlasový povel: pokračovat.`;
        speakCzech(announcement, {
          voiceURI: selectedVoiceURI,
          rate: speechRate,
          pitch: speechPitch,
          volume: speechVolume
        });
      } else {
        executeGoToStep(currentStepIndex + 1, { isAutomatic: true });
      }
    } else {
      // Session fully finished!
      setIsPlaying(false);
      stopSpeaking();
      playChime();
      speakCzech("Gratuluji. Masážní rituál je úspěšně dokončen. Vaše tělo je nyní vysoce uvolněno a mysl odpočatá.", {
        voiceURI: selectedVoiceURI,
        rate: speechRate,
        pitch: speechPitch,
        volume: speechVolume
      });
    }
  };

  // Resume the session gracefully with supportive guidance if recovering from an auto-pause
  const handleResumeSession = () => {
    setIsPaused(false);
    if (pausedForNewPart) {
      setPausedForNewPart(false);
      const step = sessionSteps[currentStepIndex];
      if (step) {
        const speechText = `Začínáme partii: ${step.routineName}. Následuje ${step.stepName}.`;
        setIsIntroSpeaking(true);
        speakCzech(speechText, {
          voiceURI: selectedVoiceURI,
          rate: speechRate,
          pitch: speechPitch,
          volume: speechVolume
        }, () => {
          setIsIntroSpeaking(false);
        });
      }
    } else {
      speakCzech("Pokračujeme", { voiceURI: selectedVoiceURI, rate: 1.1, volume: speechVolume });
    }
  };

  // Command to transition to any custom step index beautifully
  const executeGoToStep = (index: number, options?: { isAutomatic?: boolean }) => {
    if (index < 0 || index >= sessionSteps.length) return;
    setCurrentStepIndex(index);
    const step = sessionSteps[index];
    setStepSecondsRemaining(step.durationSeconds);
    setLastAnnouncedIndex(index);
    setLastWarnedStepIndex(-1);

    // Play chime gong
    playChime();

    // If this is an automatic transition during navigation, we ONLY play the chime
    // and say nothing else (as requested: "a pak jen upozorní zvukovým signálem, že je čas přejít na další hmat, ale už nic dalšího neříká")
    if (options?.isAutomatic) {
      return;
    }

    // For manual skips/clicks, we still speak to give the user confirmation feedback:
    const routine = MASSAGE_ROUTINES.find(r => r.id === step.routineId);
    if (!routine) return;

    // Verbose guidance for screen-free massage ease
    const isNewPart = index === 0 || sessionSteps[index - 1]?.routineId !== step.routineId;
    
    let speechText = "";
    if (isNewPart) {
      speechText += `Začínáme partii: ${step.routineName}. `;
    }
    
    speechText += `Následuje ${step.stepName}.`;

    setIsIntroSpeaking(true);
    speakCzech(speechText, {
      voiceURI: selectedVoiceURI,
      rate: speechRate,
      pitch: speechPitch,
      volume: speechVolume
    }, () => {
      setIsIntroSpeaking(false);
    });
  };

  // --- HANDS-FREE VOICE COMMAND CALLBACKS ---
  const voiceCallbacks = {
    onPause: () => {
      setIsPaused(true);
      speakCzech("Pauza", { voiceURI: selectedVoiceURI, rate: 1.1, volume: speechVolume });
    },
    onResume: () => {
      handleResumeSession();
    },
    onNext: () => {
      if (currentStepIndex + 1 < sessionSteps.length) {
        executeGoToStep(currentStepIndex + 1);
      } else {
        speakCzech("Jste na posledním kroku", { voiceURI: selectedVoiceURI, rate: 1.0, volume: speechVolume });
      }
    },
    onPrev: () => {
      if (currentStepIndex > 0) {
        executeGoToStep(currentStepIndex - 1);
      } else {
        speakCzech("Jste na prvním kroku", { voiceURI: selectedVoiceURI, rate: 1.0, volume: speechVolume });
      }
    },
    onRepeat: () => {
      // Announce current step info immediately
      if (sessionSteps[currentStepIndex]) {
        const step = sessionSteps[currentStepIndex];
        const speechText = `Opakuji: ${step.stepName}.`;
        speakCzech(speechText, {
          voiceURI: selectedVoiceURI,
          rate: speechRate,
          pitch: speechPitch,
          volume: speechVolume
        });
      }
    }
  };

  // Hook for voice speech recognition
  const voiceController = useVoiceCommands(voiceCallbacks);

  // Auto boot or stop mic listener depending on toggle (remains active when paused so user can say "pokračovat")
  useEffect(() => {
    if (voiceControlEnabled && isPlaying) {
      voiceController.startListening();
    } else {
      voiceController.stopListening();
    }
  }, [voiceControlEnabled, isPlaying]);

  // Smooth scroll to steps detail when routine preview is opened
  useEffect(() => {
    if (selectedPreviewRoutineId) {
      const timer = setTimeout(() => {
        const element = document.getElementById("hmaty_detail_container");
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [selectedPreviewRoutineId]);

  const handlePreviewRoutineSelect = (id: string) => {
    setSelectedPreviewRoutineId(id);
    setTimeout(() => {
      const element = document.getElementById("hmaty_detail_container");
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 120);
  };

  // Track scroll level to conditionally show Back to Library floating button (View A)
  useEffect(() => {
    const handleScroll = () => {
      const routinesElement = document.getElementById("routines_catalog");
      if (routinesElement) {
        const rect = routinesElement.getBoundingClientRect();
        if (rect.top < 0 && !isPlaying) {
          setShowScrollTopBtn(true);
        } else {
          setShowScrollTopBtn(false);
        }
      } else if (window.scrollY > 400 && !isPlaying) {
        setShowScrollTopBtn(true);
      } else {
        setShowScrollTopBtn(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isPlaying]);

  // --- ACTIONS ---

  const handleStartSession = () => {
    if (activePlan.length === 0) return;

    // Flat list of the active sessions based on user specifications
    const stepsList: SessionStep[] = [];
    let overallIdx = 0;

    activePlan.forEach(({ routineId, durationMin }) => {
      const routine = MASSAGE_ROUTINES.find(r => r.id === routineId);
      if (!routine) return;

      if (routineId === "zada") {
        const totalSecs = Math.round(durationMin * 60);
        // We have 33 total physical steps:
        // Steps 1-5: 5 steps
        // Steps 6-15 (Left): 10 steps
        // Steps 6-15 (Right): 10 steps
        // Steps 16-23: 8 steps
        // Total steps = 33
        const numPhysicalSteps = 33;
        const baseStepSecs = Math.floor(totalSecs / numPhysicalSteps);
        const remainder = totalSecs % numPhysicalSteps;

        const customSequence: { step: typeof routine.steps[0]; label: string }[] = [];

        // 1. Steps 1-5 (obě poloviny současně)
        routine.steps.filter(s => s.id >= 1 && s.id <= 5).forEach(s => {
          customSequence.push({ step: s, label: "Záda (Celkem)" });
        });

        // 2. Steps 6-15 (Levá polovina dlaně)
        routine.steps.filter(s => s.id >= 6 && s.id <= 15).forEach(s => {
          customSequence.push({ step: s, label: "Záda (Levá polovina)" });
        });

        // 3. Steps 6-15 (Pravá polovina dlaně)
        routine.steps.filter(s => s.id >= 6 && s.id <= 15).forEach(s => {
          customSequence.push({ step: s, label: "Záda (Pravá polovina)" });
        });

        // 4. Steps 16-23 (obě poloviny současně)
        routine.steps.filter(s => s.id >= 16 && s.id <= 23).forEach(s => {
          customSequence.push({ step: s, label: "Záda (Celkem)" });
        });

        customSequence.forEach((item, idx) => {
          const durationSeconds = idx === numPhysicalSteps - 1 ? baseStepSecs + remainder : baseStepSecs;
          stepsList.push({
            routineId: routine.id,
            routineName: item.label,
            stepId: item.step.id,
            stepName: item.step.name,
            stepTip: item.step.tip,
            durationSeconds,
            overallIndex: overallIdx++
          });
        });
      } else if (routineId === "leg_front") {
        // Paired routine (Left leg / Right leg)
        // Each has half the original durationMin
        const partitions = [
          { label: PAIRED_ROUTINES["leg_front"].label1, duration: durationMin / 2 },
          { label: PAIRED_ROUTINES["leg_front"].label2, duration: durationMin / 2 }
        ];

        partitions.forEach((part) => {
          const totalSecs = Math.round(part.duration * 60);
          
          const customSequence: { id: number; name: string; tip: string }[] = [];
          routine.steps.forEach(step => {
            if (step.id === 32) {
              customSequence.push(
                { id: 32, name: "STEHNO – Tepání vějířovité", tip: "Kombinace rychlého uvolňujícího tepání na velkých svalech stehna - vějíř." },
                { id: 32, name: "STEHNO – Tepání měkkými pěstmi", tip: "Kombinace rychlého uvolňujícího tepání na velkých svalech stehna - měkké pěsti." },
                { id: 32, name: "STEHNO – Tepání škubáním", tip: "Kombinace rychlého uvolňujícího tepání na velkých svalech stehna - škubání." },
                { id: 32, name: "STEHNO – Tepání smetáním", tip: "Kombinace rychlého uvolňujícího tepání na velkých svalech stehna - smetání." }
              );
            } else {
              customSequence.push({ id: step.id, name: step.name, tip: step.tip });
            }
          });

          const numSteps = customSequence.length;
          const baseStepSecs = Math.floor(totalSecs / numSteps);
          const remainder = totalSecs % numSteps;

          customSequence.forEach((step, idx) => {
            const durationSeconds = idx === numSteps - 1 ? baseStepSecs + remainder : baseStepSecs;
            stepsList.push({
              routineId: routine.id,
              routineName: part.label,
              stepId: step.id,
              stepName: step.name,
              stepTip: step.tip,
              durationSeconds,
              overallIndex: overallIdx++
            });
          });
        });
      } else if (routineId === "leg_back") {
        // Paired routine (Left leg / Right leg)
        // Each has half the original durationMin
        const partitions = [
          { label: PAIRED_ROUTINES["leg_back"].label1, duration: durationMin / 2 },
          { label: PAIRED_ROUTINES["leg_back"].label2, duration: durationMin / 2 }
        ];

        partitions.forEach((part) => {
          const totalSecs = Math.round(part.duration * 60);
          
          const customSequence: { id: number; name: string; tip: string }[] = [];
          routine.steps.forEach(step => {
            if (step.id === 21) {
              customSequence.push(
                { id: 21, name: "LÝTKO – Tepání vějířovité", tip: "Rytmické uvolňující poklepy hranou prstů na lýtku - vějíř (mimo podkolenní jamku)." },
                { id: 21, name: "LÝTKO – Tepání měkkými pěstmi", tip: "Jemné poklepávání měkkými pěstmi na lýtku (mimo podkolenní jamku)." },
                { id: 21, name: "LÝTKO – Tepání škubáním", tip: "Rychlé prstové uchopování a škubání kůže lýtka (mimo podkolenní jamku)." },
                { id: 21, name: "LÝTKO – Tepání smetáním", tip: "Jemné stíravé smetání lýtka k prstům nohy (mimo podkolenní jamku)." }
              );
            } else if (step.id === 32) {
              customSequence.push(
                { id: 32, name: "STEHNO – Tepání vějířovité", tip: "Rytmická stimulace zadního stehna vějířem prstů." },
                { id: 32, name: "STEHNO – Tepání měkkými pěstmi", tip: "Rytmické uvolňující bušení měkkými pěstmi." },
                { id: 32, name: "STEHNO – Tepání škubáním", tip: "Jemné, rychlé odtahování a škubání kůže." },
                { id: 32, name: "STEHNO – Tepání smetáním", tip: "Smetavé tahy od kolene vzhůru k hýždím." }
              );
            } else {
              customSequence.push({ id: step.id, name: step.name, tip: step.tip });
            }
          });

          const numSteps = customSequence.length;
          const baseStepSecs = Math.floor(totalSecs / numSteps);
          const remainder = totalSecs % numSteps;

          customSequence.forEach((step, idx) => {
            const durationSeconds = idx === numSteps - 1 ? baseStepSecs + remainder : baseStepSecs;
            stepsList.push({
              routineId: routine.id,
              routineName: part.label,
              stepId: step.id,
              stepName: step.name,
              stepTip: step.tip,
              durationSeconds,
              overallIndex: overallIdx++
            });
          });
        });
      } else if (routineId === "hrudnik") {
        const totalSecs = Math.round(durationMin * 60);
        
        const customSequence: { step: typeof routine.steps[0]; label: string }[] = [];

        // 1. Step 1 (Celkem)
        const step1 = routine.steps.find(s => s.id === 1);
        if (step1) {
          customSequence.push({ step: step1, label: "Hrudník (Celkem)" });
        }

        // 2. Steps 2-9 (Levá polovina)
        routine.steps.filter(s => s.id >= 2 && s.id <= 9).forEach(s => {
          customSequence.push({ step: s, label: "Hrudník (Levá polovina)" });
        });

        // 3. Steps 2-9 (Pravá polovina)
        routine.steps.filter(s => s.id >= 2 && s.id <= 9).forEach(s => {
          customSequence.push({ step: s, label: "Hrudník (Pravá polovina)" });
        });

        // 4. Step 10 (Celkem)
        const step10 = routine.steps.find(s => s.id === 10);
        if (step10) {
          customSequence.push({ step: step10, label: "Hrudník (Celkem)" });
        }

        const numSteps = customSequence.length;
        const baseStepSecs = Math.floor(totalSecs / numSteps);
        const remainder = totalSecs % numSteps;

        customSequence.forEach((item, idx) => {
          const durationSeconds = idx === numSteps - 1 ? baseStepSecs + remainder : baseStepSecs;
          stepsList.push({
            routineId: routine.id,
            routineName: item.label,
            stepId: item.step.id,
            stepName: item.step.name,
            stepTip: item.step.tip,
            durationSeconds,
            overallIndex: overallIdx++
          });
        });
      } else if (routineId === "sije") {
        const totalSecs = Math.round(durationMin * 60);
        
        const customSequence: { step: typeof routine.steps[0]; label: string }[] = [];
        
        const splitStepIds = [2, 3, 5, 6, 7, 9, 10, 11];

        routine.steps.forEach(step => {
          if (splitStepIds.includes(step.id)) {
            customSequence.push({ step, label: "Šíje v sedě (Levá strana)" });
            customSequence.push({ step, label: "Šíje v sedě (Pravá strana)" });
          } else {
            customSequence.push({ step, label: "Šíje v sedě (Celkem)" });
          }
        });

        const numSteps = customSequence.length;
        const baseStepSecs = Math.floor(totalSecs / numSteps);
        const remainder = totalSecs % numSteps;

        customSequence.forEach((item, idx) => {
          const durationSeconds = idx === numSteps - 1 ? baseStepSecs + remainder : baseStepSecs;
          stepsList.push({
            routineId: routine.id,
            routineName: item.label,
            stepId: item.step.id,
            stepName: item.step.name,
            stepTip: item.step.tip,
            durationSeconds,
            overallIndex: overallIdx++
          });
        });
      } else {
        const isPaired = routineId in PAIRED_ROUTINES;
        
        // If paired, we split to two sides, each gets half of the mins
        const partitions = isPaired 
          ? [
              { label: PAIRED_ROUTINES[routineId].label1, duration: durationMin / 2 },
              { label: PAIRED_ROUTINES[routineId].label2, duration: durationMin / 2 }
            ]
          : [{ label: routine.name, duration: durationMin }];

        partitions.forEach((part) => {
          const totalSecs = Math.round(part.duration * 60);
          const numSteps = routine.steps.length;
          const baseStepSecs = Math.floor(totalSecs / numSteps);
          const remainder = totalSecs % numSteps;

          routine.steps.forEach((step, idx) => {
            // Last step takes the rounded remainders so we fit totalSecs perfectly
            const durationSeconds = idx === numSteps - 1 ? baseStepSecs + remainder : baseStepSecs;
            
            stepsList.push({
              routineId: routine.id,
              routineName: part.label,
              stepId: step.id,
              stepName: step.name,
              stepTip: step.tip,
              durationSeconds,
              overallIndex: overallIdx++
            });
          });
        });
      }
    });

    setSessionSteps(stepsList);
    setCurrentStepIndex(0);
    setIsPlaying(true);
    setIsPaused(false);
    setVoiceControlEnabled(true);
    setPausedForNewPart(false);
    setLastWarnedStepIndex(-1);

    // Initial chime plus trigger first announcement
    setTimeout(() => {
      // Set the first step duration and play
      if (stepsList.length > 0) {
        setCurrentStepIndex(0);
        setStepSecondsRemaining(stepsList[0].durationSeconds);
        setLastAnnouncedIndex(0);
        
        playChime();
        const first = stepsList[0];
        const firstRoutine = MASSAGE_ROUTINES.find(r => r.id === first.routineId);
        
        let introMsg = `Začínáme masážní rituál. První partie je: ${first.routineName}. `;
        introMsg += `Následuje ${first.stepName}.`;
        
        setIsIntroSpeaking(true);
        speakCzech(introMsg, {
          voiceURI: selectedVoiceURI,
          rate: speechRate,
          pitch: speechPitch,
          volume: speechVolume
        }, () => {
          setIsIntroSpeaking(false);
        });
      }
    }, 300);
  };

  const handleStopSession = () => {
    setIsPlaying(false);
    setIsPaused(false);
    setIsIntroSpeaking(false);
    stopSpeaking();
    voiceController.stopListening();
  };

  const handleTestVoice = () => {
    speakCzech("Zkouška hlasu. Hlasový průvodce je nastaven a připraven na vaši masáž.", {
      voiceURI: selectedVoiceURI,
      rate: speechRate,
      pitch: speechPitch,
      volume: speechVolume
    });
  };

  // Plan actions
  const toggleRoutineSelected = (id: string) => {
    const exist = activePlan.find(item => item.routineId === id);
    if (exist) {
      setActivePlan(activePlan.filter(item => item.routineId !== id));
    } else {
      const routine = MASSAGE_ROUTINES.find(r => r.id === id);
      setActivePlan([...activePlan, { routineId: id, durationMin: routine?.defaultDurationMin || 10 }]);
    }
  };

  const updateDuration = (id: string, mins: number) => {
    const targetItem = activePlan.find(item => item.routineId === id);
    if (!targetItem) return;
    
    const oldMins = targetItem.durationMin;
    const newMins = Math.max(2, mins); // Minimum 2 minutes per routine
    const delta = newMins - oldMins;
    
    if (delta === 0) return;
    
    const others = activePlan.filter(item => item.routineId !== id);
    if (others.length === 0) {
      // Dynamic fallback if it is the only routine in the plan
      setActivePlan(activePlan.map(item => {
        if (item.routineId === id) {
          return { ...item, durationMin: newMins };
        }
        return item;
      }));
      return;
    }
    
    const tempOthers = others.map(item => ({ ...item }));
    let remainingToDistribute = Math.abs(delta);
    const step = delta > 0 ? -1 : 1; // If we increased the target, we subtract from others; if we decreased, we add to others
    
    let attempts = 0;
    const maxAttempts = 1000;
    let index = 0;
    
    while (remainingToDistribute > 0 && attempts < maxAttempts) {
      attempts++;
      const currentOther = tempOthers[index % tempOthers.length];
      const proposedVal = currentOther.durationMin + step;
      
      if (step === 1 || (step === -1 && proposedVal >= 2)) {
        currentOther.durationMin = proposedVal;
        remainingToDistribute--;
      }
      
      index++;
      if (index % tempOthers.length === 0) {
        const canModify = tempOthers.some(item => step === 1 || item.durationMin + step >= 2);
        if (!canModify) {
          break;
        }
      }
    }
    
    const distributedDelta = Math.abs(delta) - remainingToDistribute;
    const finalNewMins = oldMins + (delta > 0 ? distributedDelta : -distributedDelta);
    
    setActivePlan(activePlan.map(item => {
      if (item.routineId === id) {
        return { ...item, durationMin: finalNewMins };
      } else {
        const updatedOther = tempOthers.find(o => o.routineId === item.routineId);
        return updatedOther ? { ...item, durationMin: updatedOther.durationMin } : item;
      }
    }));
  };

  const movePlanItem = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === activePlan.length - 1) return;

    const swapIdx = direction === 'up' ? index - 1 : index + 1;
    const updated = [...activePlan];
    const temp = updated[index];
    updated[index] = updated[swapIdx];
    updated[swapIdx] = temp;
    setActivePlan(updated);
  };

  const removePlanItem = (id: string) => {
    setActivePlan(activePlan.filter(item => item.routineId !== id));
  };

  // Calculates overall summation times
  const totalPlanMinutes = activePlan.reduce((acc, item) => acc + item.durationMin, 0);

  // Time format convert helper (MM:SS)
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  // Compute stats for current active run
  const activeStep = sessionSteps[currentStepIndex];
  const activeRoutine = MASSAGE_ROUTINES.find(r => r.id === activeStep?.routineId);

  // Total session remaining calculation
  const totalSessionDurationSeconds = sessionSteps.reduce((acc, step) => acc + step.durationSeconds, 0);
  const totalElapsedSeconds = sessionSteps.slice(0, currentStepIndex).reduce((acc, s) => acc + s.durationSeconds, 0) + 
    (activeStep ? (activeStep.durationSeconds - stepSecondsRemaining) : 0);
  const totalRemainingSeconds = Math.max(0, totalSessionDurationSeconds - totalElapsedSeconds);

  // Remaining time of current body part (active side)
  const activePartTotalSteps = sessionSteps.filter(s => s.routineName === activeStep?.routineName);
  const activePartElapsedStepsTime = activePartTotalSteps
    .filter(s => s.overallIndex < currentStepIndex)
    .reduce((acc, s) => acc + s.durationSeconds, 0) + (activeStep ? (activeStep.durationSeconds - stepSecondsRemaining) : 0);
  const activePartTotalTime = activePartTotalSteps.reduce((acc, s) => acc + s.durationSeconds, 0);
  const activePartRemainingSeconds = Math.max(0, activePartTotalTime - activePartElapsedStepsTime);

  return (
    <div className="min-h-screen bg-spa-bg selection:bg-spa-soft flex flex-col font-sans" id="app_root">
      {/* HEADER BAR */}
      <header className="border-b border-spa-soft bg-spa-cream py-5 px-6 shrink-0 relative z-10 shadow-sm" id="main_header">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-spa-sage flex items-center justify-center text-spa-cream" id="logo_container">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-spa-dark font-serif md:text-2xl" id="title_heading">
                Hlasový Průvodce Masážemi
              </h1>
              <p className="text-xs text-spa-sage/80" id="subtitle_para">
                Bezdotykový masérský asistent s časovačem na míru
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-spa-sage" id="meta_status">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Plně funkční offline syntéza</span>
          </div>
        </div>
      </header>

      {/* COMPONENT BODY */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 flex flex-col justify-stretch" id="main_content">
        <AnimatePresence mode="wait">
          {!isPlaying ? (
            // --- VIEW A: CONFIGURATION & PLANNER ---
            <motion.div
              key="setup"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start align-stretch h-full"
              id="setup_panel"
            >
              {/* Left Side: Planning, Routines */}
              <div className="lg:col-span-8 space-y-6" id="planner_left_side">
                
                {/* Intro Card */}
                <div className="bg-spa-cream rounded-2xl border border-spa-soft p-6 shadow-sm relative overflow-hidden" id="intro_card">
                  <div className="absolute right-0 bottom-0 text-spa-sage/5 transform translate-y-6 translate-x-6 pointer-events-none">
                    <Heart className="h-64 w-64" />
                  </div>
                  <h3 className="text-lg font-bold font-serif text-spa-dark flex items-center gap-2 mb-2" id="ritual_introduction">
                    Vítejte v zenovém masážním průvodci
                  </h3>
                  <p className="text-sm text-gray-600 leading-relaxed max-w-2xl" id="desc_para">
                    Tato aplikace byla navržena tak, abyste mohli masírovat partnera, klienta nebo sami sebe 
                    <strong> bez nutnosti neustále brát telefon do ruky a dívat se na obrazovku</strong>. 
                    Nativní hlasový syntetizér vás krok za krokem navede na jednotlivé hmaty a upozorní vás na přechody, zatímco mikrofon vám umožní ovládat časovač hlasem.
                  </p>
                </div>

                {/* Sestavování plánu */}
                <div className="bg-spa-cream rounded-2xl border border-spa-soft p-6 shadow-sm space-y-4" id="routine_builder_card">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-spa-soft pb-3" id="plan_header_block">
                    <div>
                      <h2 className="text-md sm:text-lg font-bold font-serif text-spa-dark flex items-center gap-2">
                        <Clock className="text-spa-gold h-5 w-5" /> Sestavte si masážní plán
                      </h2>
                      <p className="text-xs text-gray-500">
                        Vyberte partie a upravte délku sekce podle svých časových možností.
                      </p>
                      
                      {/* Presets segment */}
                      <div className="flex flex-wrap gap-2 mt-2" id="presets_quick_selectors">
                        <span className="text-[10px] uppercase font-bold text-gray-400 self-center mr-1">Předvolby:</span>
                        <button
                          onClick={() => {
                            setActivePlan([
                              { routineId: "zada", durationMin: 13 },
                              { routineId: "hyzde", durationMin: 4 },
                              { routineId: "leg_back", durationMin: 15 },
                              { routineId: "leg_front", durationMin: 14 },
                              { routineId: "hrudnik", durationMin: 7 },
                              { routineId: "bricho", durationMin: 5 },
                              { routineId: "arm", durationMin: 22 },
                              { routineId: "sije", durationMin: 10 }
                            ]);
                          }}
                          className="px-2 py-1 rounded bg-spa-soft hover:bg-spa-sage hover:text-spa-cream text-[11px] font-semibold text-spa-sage transition-all border border-spa-sage/10 flex items-center gap-1"
                          id="preset_btn_cele_telo_90"
                          title="Profesionální rituál celého těla (90m)"
                        >
                          <Sparkles className="h-3 w-3 text-spa-gold" />
                          Celé tělo (90m)
                        </button>
                        <button
                          onClick={() => {
                            setActivePlan([
                              { routineId: "zada", durationMin: 8 },
                              { routineId: "hyzde", durationMin: 3 },
                              { routineId: "leg_back", durationMin: 10 },
                              { routineId: "leg_front", durationMin: 9 },
                              { routineId: "hrudnik", durationMin: 5 },
                              { routineId: "bricho", durationMin: 4 },
                              { routineId: "arm", durationMin: 14 },
                              { routineId: "sije", durationMin: 7 }
                            ]);
                          }}
                          className="px-2 py-1 rounded bg-spa-soft hover:bg-spa-sage hover:text-spa-cream text-[11px] font-semibold text-spa-sage transition-all border border-spa-sage/10 flex items-center gap-1"
                          id="preset_btn_cele_telo_60"
                          title="Rychlý express rituál (60m)"
                        >
                          <Sparkles className="h-3 w-3" />
                          Celé tělo (60m)
                        </button>
                        <button
                          onClick={() => {
                            setActivePlan([
                              { routineId: "zada", durationMin: 18 },
                              { routineId: "sije", durationMin: 12 }
                            ]);
                          }}
                          className="px-2 py-1 rounded bg-spa-soft hover:bg-spa-sage hover:text-spa-cream text-[11px] font-semibold text-spa-sage transition-all border border-spa-sage/10 flex items-center gap-1"
                          id="preset_btn_zada_sije"
                          title="Uvolnění horní poloviny těla (30m)"
                        >
                          Záda & šíje (30m)
                        </button>
                        <button
                          onClick={() => {
                            setActivePlan([
                              { routineId: "hyzde", durationMin: 7 },
                              { routineId: "leg_back", durationMin: 20 },
                              { routineId: "leg_front", durationMin: 18 }
                            ]);
                          }}
                          className="px-2 py-1 rounded bg-spa-soft hover:bg-spa-sage hover:text-spa-cream text-[11px] font-semibold text-spa-sage transition-all border border-spa-sage/10 flex items-center gap-1"
                          id="preset_btn_dolni_cast"
                          title="Detailní masáž nohou a hýždí (45m)"
                        >
                          Dolní část (45m)
                        </button>
                        <button
                          onClick={() => setActivePlan([])}
                          className="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-[11px] font-semibold text-rose-700 transition-all border border-rose-200/40 flex items-center gap-1 animate-fadeIn"
                          id="preset_btn_clear"
                        >
                          Vyčistit
                        </button>
                      </div>
                    </div>
                    {activePlan.length > 0 && (
                      <div className="bg-spa-soft px-3 py-1.5 rounded-full text-xs font-semibold text-spa-sage shrink-0" id="total_time_badge">
                        Celkem: {totalPlanMinutes} minut
                      </div>
                    )}
                  </div>

                  {/* Smart automatic duration allocation */}
                  {activePlan.length > 0 && (
                    <div className="bg-spa-soft/30 p-4 rounded-xl border border-spa-soft/80 space-y-3" id="smart_allocator_panel">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Sliders className="h-4 w-4 text-spa-gold" />
                          <span className="text-xs font-bold text-spa-dark uppercase tracking-wider">Chytré automatické rozpočítání celkové délky</span>
                        </div>
                        <span className="text-xs font-semibold text-spa-sage bg-spa-soft px-2.5 py-1 rounded-full border border-spa-sage/10 text-[11px]">
                          Průměr: {Math.round(totalPlanMinutes / activePlan.length)} min / partii
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                        {/* Selector for target duration */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-gray-650">
                            <span>Požadovaný celkový čas sezení:</span>
                            <span className="font-mono font-bold text-spa-sage text-sm">{totalPlanMinutes} minut</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <input
                              type="range"
                              min={Math.max(10, activePlan.length * 2)}
                              max="180"
                              step="5"
                              value={totalPlanMinutes || 60}
                              onChange={(e) => {
                                const targetVal = parseInt(e.target.value);
                                const reallocated = applyTotalDurationAllocation(targetVal, activePlan);
                                setActivePlan(reallocated);
                              }}
                              className="w-full accent-spa-sage cursor-pointer h-1.5 bg-spa-soft rounded-lg appearance-none"
                            />
                          </div>
                        </div>

                        {/* Quick target buttons */}
                        <div className="space-y-1.5">
                          <span className="text-[10px] uppercase font-bold text-gray-400 block">Nastavit rychlý celkový čas sezení:</span>
                          <div className="flex flex-wrap gap-1.5">
                            {[30, 45, 60, 90, 120].map((mins) => (
                              <button
                                key={mins}
                                onClick={() => {
                                  const reallocated = applyTotalDurationAllocation(mins, activePlan);
                                  setActivePlan(reallocated);
                                }}
                                className="flex-1 px-2.5 py-1 text-center bg-white hover:bg-spa-soft border border-spa-soft text-xs font-bold text-spa-dark rounded-lg transition-all"
                              >
                                {mins} min
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                      <p className="text-[10px] text-gray-400 leading-normal">
                        * Poměry se rozpočítají anatomicky podle doporučené délky jednotlivých svalových skupin. Pro párové partie se čas automaticky dělí půl na půl pro levou i pravou polovinu těla.
                      </p>
                    </div>
                  )}

                  {/* Active plan editor list */}
                  {activePlan.length === 0 ? (
                    <div className="py-12 text-center border-2 border-dashed border-spa-soft rounded-xl text-gray-500 space-y-2" id="empty_plan_alert">
                      <Sliders className="h-8 w-8 mx-auto text-spa-gold/60" />
                      <p className="font-medium text-sm">Váš plán je momentálně prázdný.</p>
                      <p className="text-xs text-gray-400">Kliknutím na sady partií níže přidejte sekce k masáži.</p>
                    </div>
                  ) : (
                    <div className="space-y-3" id="active_plan_items">
                      {activePlan.map((planItem, index) => {
                        const routine = MASSAGE_ROUTINES.find(r => r.id === planItem.routineId);
                        if (!routine) return null;
                        const isPaired = planItem.routineId in PAIRED_ROUTINES;
                        return (
                          <motion.div
                            key={planItem.routineId}
                            layoutId={`planItem-${planItem.routineId}`}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-spa-bg border border-spa-soft rounded-xl hover:border-spa-sage/30 transition-colors"
                            id={`planItem_box_${planItem.routineId}`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="text-xs font-mono font-bold bg-spa-soft text-spa-sage h-6 w-6 rounded-full flex items-center justify-center">
                                {index + 1}
                              </span>
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4 className="text-xs sm:text-sm font-bold text-spa-dark">{routine.name}</h4>
                                </div>
                                <p className="text-xs text-gray-550 flex items-center gap-1 mt-0.5">
                                  <span>
                                    {planItem.routineId === "zada" ? "33 (23 hmatů)" :
                                     planItem.routineId === "leg_front" ? "37 (34 hmatů)" :
                                     planItem.routineId === "leg_back" ? "40 (34 hmatů)" :
                                     planItem.routineId === "hrudnik" ? "18 (10 hmatů)" :
                                     planItem.routineId === "sije" ? "27 (19 hmatů)" :
                                     `${routine.steps.length} hmatů`}
                                  </span>
                                  <span>•</span>
                                  <span>
                                    {planItem.routineId === "zada" ? `průměrně: ${Math.round((planItem.durationMin * 60) / 33)}s / hmat` :
                                     planItem.routineId === "hrudnik" ? `průměrně: ${Math.round((planItem.durationMin * 60) / 18)}s / hmat` :
                                     planItem.routineId === "sije" ? `průměrně: ${Math.round((planItem.durationMin * 60) / 27)}s / hmat` :
                                     planItem.routineId === "leg_front" ? `průměrně: ${Math.round(((planItem.durationMin / 2) * 60) / 37)}s / hmat` :
                                     planItem.routineId === "leg_back" ? `průměrně: ${Math.round(((planItem.durationMin / 2) * 60) / 40)}s / hmat` :
                                     `průměrně: ${Math.round(((isPaired ? planItem.durationMin / 2 : planItem.durationMin) * 60) / routine.steps.length)}s / hmat`}
                                  </span>
                                </p>
                              </div>
                            </div>

                            {/* Middle section: Sliders */}
                            <div className="flex-1 max-w-md mx-0 sm:mx-6 flex items-center gap-3">
                              <span className="text-xs text-gray-400 font-medium">Delka:</span>
                              <input 
                                type="range" 
                                min="2" 
                                max="45" 
                                value={planItem.durationMin}
                                onChange={(e) => updateDuration(planItem.routineId, parseInt(e.target.value))}
                                className="w-full accent-spa-sage cursor-pointer h-1 bg-spa-soft rounded-lg appearance-none"
                              />
                              <span className="text-xs font-mono text-spa-sage font-bold shrink-0 min-w-[50px] text-right">
                                {planItem.durationMin} min
                              </span>
                            </div>

                            {/* Move and delete tools */}
                            <div className="flex items-center gap-1 justify-end shrink-0">
                              <button 
                                onClick={() => movePlanItem(index, 'up')}
                                disabled={index === 0}
                                className="p-1 px-2 rounded hover:bg-spa-soft disabled:opacity-30 text-spa-dark"
                                title="Posunout nahoru"
                              >
                                <ArrowUp className="h-4 w-4" />
                              </button>
                              <button 
                                onClick={() => movePlanItem(index, 'down')}
                                disabled={index === activePlan.length - 1}
                                className="p-1 px-2 rounded hover:bg-spa-soft disabled:opacity-30 text-spa-dark"
                                title="Posunout dolů"
                              >
                                <ArrowDown className="h-4 w-4" />
                              </button>
                              <button 
                                onClick={() => removePlanItem(planItem.routineId)}
                                className="p-1.5 px-2 rounded text-rose-600 hover:bg-rose-50"
                                title="Odebrat z plánu"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}

                  {/* Actions to launch */}
                  <div className="pt-3 flex flex-col sm:flex-row gap-4 justify-between items-center" id="session_launcher_panel">
                    <p className="text-xs text-spa-sage italic max-w-sm text-center sm:text-left">
                      Tip: Kliknutím a tažením posuvníku dělíte čas rovnoměrně na všechny hmaty obsažené v dané masáži.
                    </p>
                    <button
                      onClick={handleStartSession}
                      disabled={activePlan.length === 0}
                      className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-spa-sage text-spa-cream hover:bg-spa-dark transition-all font-semibold text-sm tracking-wide shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                      id="launch_session_btn"
                    >
                      <Play className="h-4 w-4 fill-spa-cream" /> Spustit masážní sezení
                    </button>
                  </div>
                </div>

                {/* Sestavy k výběru */}
                <div className="bg-spa-cream rounded-2xl border border-spa-soft p-6 shadow-sm" id="routines_catalog">
                  <h3 className="text-md sm:text-lg font-bold font-serif text-spa-dark mb-4 flex items-center gap-2">
                    <BookOpen className="text-spa-gold h-5 w-5" /> Knihovna masérských sestav
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" id="catalog_grid">
                    {MASSAGE_ROUTINES.map((r) => {
                      const isSelected = activePlan.some(item => item.routineId === r.id);
                      return (
                        <div
                          key={r.id}
                          className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                            isSelected 
                              ? "border-spa-sage bg-spa-soft/40" 
                              : "border-spa-soft bg-spa-cream hover:border-gray-300"
                          }`}
                          onClick={() => toggleRoutineSelected(r.id)}
                          id={`catalog_item_${r.id}`}
                        >
                          <div>
                            <div className="flex justify-between items-start gap-2">
                              <h4 className="text-sm font-semibold text-spa-dark">{r.name}</h4>
                              <div className={`h-4.5 w-4.5 rounded-full flex items-center justify-center text-xs shrink-0 ${
                                isSelected ? "bg-spa-sage text-spa-cream animate-safe-pulse" : "border border-gray-300"
                              }`}>
                                {isSelected && <Check className="h-3.5 w-3.5" />}
                              </div>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                              Skládá se z <strong className="text-spa-sage font-medium">{r.steps.length} hmatů</strong> od úvodního tření až po chvění a zakončení.
                            </p>
                          </div>

                           <div className="mt-3 pt-2 border-t border-dashed border-spa-soft flex justify-between items-center" id={`catalog_bottom_${r.id}`}>
                            <span className="text-xs text-gray-500 font-mono">Doporučeno: {r.defaultDurationMin} min</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePreviewRoutineSelect(r.id);
                              }}
                              className="text-[10px] uppercase tracking-wider font-bold text-spa-gold hover:text-spa-sage flex items-center gap-0.5 cursor-pointer"
                              id={`detail_btn_${r.id}`}
                            >
                              Zobrazit hmaty <ChevronRight className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Hmat List Preview (Inside Config) */}
                {selectedPreviewRoutineId && (
                  <div className="bg-spa-cream rounded-2xl border border-spa-soft p-6 shadow-sm h-auto font-sans" id="hmaty_detail_container">
                    {(() => {
                      const r = MASSAGE_ROUTINES.find(item => item.id === selectedPreviewRoutineId);
                      if (!r) return null;
                      return (
                        <div className="space-y-4">
                          <div className="flex justify-between items-center border-b border-spa-soft pb-2 gap-2">
                            <div>
                              <h3 className="text-md font-bold font-serif text-spa-dark">
                                Detailní postup: <span className="text-spa-sage">{r.name}</span>
                              </h3>
                              <p className="text-xs text-gray-500">Zákres všech hmatů a střídání tahů.</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={(e) => {
                                  e.preventDefault();
                                  const element = document.getElementById("routines_catalog");
                                  if (element) {
                                    element.scrollIntoView({ behavior: "smooth", block: "start" });
                                  }
                                }}
                                className="text-xs px-2.5 py-1.5 rounded-lg font-semibold bg-white border border-spa-soft text-spa-dark hover:bg-spa-soft transition-all flex items-center gap-1 cursor-pointer"
                                title="Zpět nahoru na Knihovnu"
                              >
                                <ArrowUp className="h-3.5 w-3.5 text-spa-sage" /> 
                                <span className="hidden sm:inline">Zpět ke knihovně</span>
                              </button>
                              <button 
                                onClick={() => toggleRoutineSelected(r.id)}
                                className={`text-xs px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                                  activePlan.some(item => item.routineId === r.id)
                                    ? "bg-rose-50 text-rose-600 border border-rose-200"
                                    : "bg-spa-soft text-spa-sage border border-spa-massage/10"
                                }`}
                              >
                                {activePlan.some(item => item.routineId === r.id) ? "Odebrat" : "Přidat do plánu"}
                              </button>
                            </div>
                          </div>

                          {/* Routine explicit notes */}
                          {r.notes && r.notes.length > 0 && (
                            <div className="p-3.5 bg-amber-50/50 border border-amber-200/50 text-amber-900 rounded-xl text-xs space-y-1">
                              <h5 className="font-bold flex items-center gap-1.5 text-amber-800">
                                <Info className="h-3.5 w-3.5 shrink-0" /> DŮLEŽITÉ PRAVIDLO PRO PARTII:
                              </h5>
                              <ul className="list-disc list-inside space-y-0.5 font-medium pl-1">
                                {r.notes.map((note, i) => (
                                  <li key={i}>{note}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Steps loop */}
                          <div className="max-h-60 overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-gray-700" id="preview_steps_grid">
                            {r.steps.map((st) => (
                              <div key={st.id} className="p-2.5 rounded-lg bg-spa-bg border border-spa-soft hover:bg-spa-cream transition-colors">
                                <p className="font-semibold text-spa-dark flex items-start gap-1">
                                  <span className="text-spa-gold font-mono">{st.id}.</span> 
                                  <span>{st.name}</span>
                                </p>
                                {st.tip && <p className="text-gray-500 mt-1 italic pl-4 text-[11px]">{st.tip}</p>}
                              </div>
                            ))}
                          </div>

                          {/* Quick return link at bottom */}
                          <div className="flex justify-end pt-2 border-t border-dashed border-spa-soft">
                            <button
                              onClick={(e) => {
                                e.preventDefault();
                                const element = document.getElementById("routines_catalog");
                                if (element) {
                                  element.scrollIntoView({ behavior: "smooth", block: "start" });
                                }
                              }}
                              className="text-xs text-spa-sage hover:text-spa-dark font-semibold flex items-center gap-1 transition-colors hover:underline cursor-pointer"
                              id="preview_bottom_back_link"
                            >
                              <ArrowUp className="h-3.5 w-3.5" style={{ animationDuration: '2s' }} /> Návrat nahoru na Knihovnu masérských sestav
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>

              {/* Right Side: Configuration Sidebar */}
              <div className="lg:col-span-4 space-y-6" id="planner_right_side">
                
                {/* Voice / TTS Setup Panel */}
                <div className="bg-spa-cream rounded-2xl border border-spa-soft p-6 shadow-sm space-y-4" id="audio_settings_block">
                  <h3 className="text-md font-bold font-serif text-spa-dark border-b border-spa-soft pb-2 flex items-center gap-2">
                    <Sliders className="text-spa-gold h-4 w-4" /> Hlasové nastavení
                  </h3>

                  {/* Voice Selector */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500">Výběr hlasu ze systému:</label>
                    {voices.length === 0 ? (
                      <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded">
                        Hlasová syntéza se načítá... Použije se výchozí hlas v prohlížeči.
                      </p>
                    ) : (() => {
                      const czVoices = voices.filter(v => v.lang.toLowerCase().includes("cs") || v.lang.toLowerCase().includes("cz"));
                      const otherVoices = voices.filter(v => !v.lang.toLowerCase().includes("cs") && !v.lang.toLowerCase().includes("cz"));
                      return (
                        <div className="space-y-2">
                          <select
                            value={selectedVoiceURI}
                            onChange={(e) => setSelectedVoiceURI(e.target.value)}
                            className="w-full text-xs p-2.5 rounded-xl border border-spa-soft bg-spa-bg text-spa-dark focus:border-spa-sage focus:outline-none shadow-sm"
                          >
                            {czVoices.length > 0 && (
                              <optgroup label="Podporované české hlasy">
                                {czVoices.map((v) => {
                                  const nameLower = v.name.toLowerCase();
                                  // Czech female voice markers (Tereza, Iveta, Google, Lada or standard locales)
                                  const isFemale = nameLower.includes("tereza") || nameLower.includes("iveta") || nameLower.includes("google") || nameLower.includes("lada") || nameLower.includes("cs-cz") || nameLower.includes("female");
                                  return (
                                    <option key={v.voiceURI} value={v.voiceURI}>
                                      {isFemale ? "👩" : "👤"} {v.name} {isFemale ? " (Ženský hlas)" : " (Český)"}
                                    </option>
                                  );
                                })}
                              </optgroup>
                            )}
                            {otherVoices.length > 0 && (
                              <optgroup label="Ostatní jazykové moduly zařízení">
                                {otherVoices.map((v) => (
                                  <option key={v.voiceURI} value={v.voiceURI}>
                                    🌐 {v.name} ({v.lang})
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </select>
                          
                          {/* Collapsible installation helper */}
                          <div className="border border-spa-soft/60 rounded-xl overflow-hidden bg-white text-xs shadow-xs">
                            <button
                              type="button"
                              onClick={() => setShowVoiceHelp(!showVoiceHelp)}
                              className="w-full p-2 px-2.5 text-left hover:bg-spa-soft/20 flex justify-between items-center text-gray-500 font-medium transition-colors"
                            >
                              <span className="flex items-center gap-1">👩 Chcete lepší/ženský hlas?</span>
                              <span className="text-[10px] text-spa-sage font-bold">{showVoiceHelp ? "Zavřít ▲" : "Zjistit jak ▼"}</span>
                            </button>
                            {showVoiceHelp && (
                              <div className="p-3 border-t border-spa-soft space-y-2.5 text-[11px] leading-relaxed text-gray-650 bg-spa-bg">
                                <p className="font-semibold text-spa-dark">Zlepšení hlasového předčítání na vašem zařízení:</p>
                                <div className="space-y-2 text-[10.5px]">
                                  <div className="border-l-2 border-spa-gold pl-2">
                                    <span className="font-bold text-spa-dark">Windows (Hlas Tereza):</span>
                                    <p className="text-gray-500 mt-0.5">V systému otevřete Nastavení ➔ Jazyk ➔ Řeč ➔ přidejte Jazyk Čeština. Automaticky se tím zpřístupní hlas *Microsoft Tereza*.</p>
                                  </div>
                                  <div className="border-l-2 border-spa-sage pl-2">
                                    <span className="font-bold text-spa-dark">Android / Google:</span>
                                    <p className="text-gray-500 mt-0.5">Nastavení ➔ Jazyky a vstup ➔ Převod textu na řeč ➔ zvolte *Služby Google* ➔ v nastavení stáhněte české hlasové sady (české Hlasy 1-3 jsou ženské).</p>
                                  </div>
                                  <div className="border-l-2 border-spa-sage/60 pl-2">
                                    <span className="font-bold text-spa-dark">Apple (Hlas Iveta):</span>
                                    <p className="text-gray-500 mt-0.5">Zpřístupnění ➔ Předčítání obsahu ➔ Hlasy ➔ Čeština ➔ stáhněte si hlas *Iveta* v nejvyšší (vylepšené) kvalitě.</p>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Rate / Speed Slider */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-gray-500">
                      <span>Rychlost hlasu (tempo):</span>
                      <span className="font-mono text-spa-sage">{speechRate}x</span>
                    </div>
                    <input 
                      type="range" 
                      min="0.7" 
                      max="1.4" 
                      step="0.05"
                      value={speechRate}
                      onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                      className="w-full accent-spa-sage cursor-pointer h-1 bg-spa-soft rounded-lg appearance-none"
                    />
                  </div>

                  {/* Volume Slider */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-gray-500">
                      <span>Hlasitost namluvení:</span>
                      <span className="font-mono text-spa-sage">{Math.round(speechVolume * 100)}%</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="1.0" 
                      step="0.1"
                      value={speechVolume}
                      onChange={(e) => setSpeechVolume(parseFloat(e.target.value))}
                      className="w-full accent-spa-sage cursor-pointer h-1 bg-spa-soft rounded-lg appearance-none"
                    />
                  </div>

                  {/* Checkbox settings */}
                  <div className="space-y-3 pt-2 text-xs text-gray-700" id="voice_checkboxes">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={includeTips}
                        onChange={(e) => setIncludeTips(e.target.checked)}
                        className="accent-spa-sage h-4 w-4 rounded"
                      />
                      <span>Zobrazovat textové instrukce a pokyny na obrazovce</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={warnBeforeEnd}
                        onChange={(e) => setWarnBeforeEnd(e.target.checked)}
                        className="accent-spa-sage h-4 w-4 rounded"
                      />
                      <span>Upozornění hlasem 5s před koncem hmatu ("následuje...")</span>
                    </label>
                  </div>

                  <button
                    onClick={handleTestVoice}
                    className="w-full py-2 border border-spa-sage/30 text-spa-sage hover:bg-spa-soft text-xs font-semibold rounded-xl tracking-wider uppercase transition-colors"
                  >
                    Vyzkoušet zkušební hlášení
                  </button>
                </div>

                {/* Voice Control Commands Panel */}
                <div className="bg-spa-cream rounded-2xl border border-spa-soft p-6 shadow-sm space-y-3" id="voice_commands_info">
                  <h3 className="text-md font-bold font-serif text-spa-dark border-b border-spa-soft pb-2 flex items-center gap-2">
                    <Mic className="text-spa-gold h-4 w-4" /> Hlasové bezdotykové ovládání
                  </h3>
                  
                  <div className="flex items-center justify-between" id="voice_toggle_block">
                    <div>
                      <span className="text-xs font-semibold text-gray-500">Aktivovat mikrofon v sezení:</span>
                      <p className="text-[10px] text-gray-400">Timer můžete řídit hlasem.</p>
                    </div>
                    <button
                      onClick={() => setVoiceControlEnabled(!voiceControlEnabled)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        voiceControlEnabled ? "bg-spa-sage" : "bg-spa-soft"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-spa-cream shadow ring-0 transition duration-200 ease-in-out ${
                          voiceControlEnabled ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="p-3 bg-spa-bg rounded-xl border border-spa-soft space-y-2 mt-2" id="available_commands_grid">
                    <p className="text-[10px] font-bold text-spa-sage uppercase tracking-wider">
                      Užitečné české hlasové příkazy:
                    </p>
                    <div className="space-y-1.5 text-xs text-gray-600 font-medium">
                      <div className="flex justify-between border-b border-dashed border-spa-soft pb-1">
                        <span className="font-mono bg-spa-soft text-spa-sage px-1.5 rounded text-[10px]">&quot;pauza&quot; / &quot;stop&quot;</span>
                        <span className="text-gray-500">Pozastaví odpočet</span>
                      </div>
                      <div className="flex justify-between border-b border-dashed border-spa-soft pb-1">
                        <span className="font-mono bg-spa-soft text-spa-sage px-1.5 rounded text-[10px]">&quot;start&quot; / &quot;pokračovat&quot;</span>
                        <span className="text-gray-500">Spustí odpočet znova</span>
                      </div>
                      <div className="flex justify-between border-b border-dashed border-spa-soft pb-1">
                        <span className="font-mono bg-spa-soft text-spa-sage px-1.5 rounded text-[10px]">&quot;další&quot; / &quot;dál&quot;</span>
                        <span className="text-gray-500">Skočí na další hmat</span>
                      </div>
                      <div className="flex justify-between border-b border-dashed border-spa-soft pb-1">
                        <span className="font-mono bg-spa-soft text-spa-sage px-1.5 rounded text-[10px]">&quot;zpět&quot;</span>
                        <span className="text-gray-500">Vrátí na minulý hmat</span>
                      </div>
                      <div className="flex justify-between pb-0.5">
                        <span className="font-mono bg-spa-soft text-spa-sage px-1.5 rounded text-[10px]">&quot;opakovat&quot;</span>
                        <span className="text-gray-500">Znovu nadiktuje instrukci</span>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </motion.div>
          ) : (
            // --- VIEW B: ACTIVE TRANQUIL PLAYING TIMER ---
            <motion.div
              key="playing"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.5 }}
              className="flex-1 flex flex-col justify-between py-2 sm:py-6"
              id="active_timer_container"
            >
              {/* Back out handle */}
              <div className="flex justify-between items-center mb-4 border-b border-spa-soft/40 pb-2" id="active_header">
                <div className="flex items-center gap-3">
                  <Activity className="h-5 w-5 text-spa-gold animate-pulse" />
                  <span className="text-sm font-semibold tracking-wider text-spa-sage uppercase block">
                    Masážní sezení probíhá
                  </span>
                </div>
                <button
                  onClick={handleStopSession}
                  className="text-xs px-4 py-2 hover:bg-rose-50 text-rose-600 font-semibold border border-rose-200 rounded-xl transition-all shadow-sm"
                  id="terminate_session_btn"
                >
                  Ukončit sezení
                </button>
              </div>

              {/* Central Dynamic Timer and Text Frame */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 my-auto items-center" id="session_running_body">
                
                {/* Visual Timer Display Column (4 cols) */}
                <div className="lg:col-span-5 flex flex-col items-center justify-center p-4" id="timer_face_col">
                  {/* Outer circle with pulsing animation indicating rhythm */}
                  <div className="relative h-64 w-64 sm:h-80 sm:w-80 rounded-full bg-spa-cream border border-spa-soft flex items-center justify-center shadow-md animate-safe-pulse" id="timer_disc">
                    
                    {/* SVG progress layer */}
                    <svg className="absolute top-0 left-0 w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r="45"
                        className="stroke-spa-soft stroke-[2] fill-none"
                      />
                      {activeStep && (
                        <circle
                          cx="50"
                          cy="50"
                          r="45"
                          className="stroke-spa-sage stroke-[3.5] fill-none transition-all duration-1000"
                          strokeDasharray="282.7"
                          strokeDashoffset={`${
                            282.7 * (1 - stepSecondsRemaining / activeStep.durationSeconds)
                          }`}
                        />
                      )}
                    </svg>

                    {/* Timer digits overlay */}
                    <div className="text-center z-10" id="large_clock_overlay">
                      <span className="text-sm font-mono tracking-widest text-spa-sage font-bold block uppercase mb-1">
                        zbývá hmatu
                      </span>
                      <span className="text-5xl sm:text-6xl font-bold font-mono text-spa-dark block mb-2" id="big_step_remaining">
                        {formatTime(stepSecondsRemaining)}
                      </span>
                      {activeStep && (
                        <span className="text-xs font-medium text-gray-400 bg-spa-soft px-3 py-1 rounded-full">
                          celkem {activeStep.durationSeconds}s
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Massive Legible Instructional Detail (7 cols) */}
                <div className="lg:col-span-7 space-y-6 text-center lg:text-left" id="step_detail_col">
                  {activeStep ? (
                    <div className="space-y-5" id="step_text_box">
                      {/* Active Routine Info */}
                      <div>
                        <div className="inline-flex items-center gap-1.5 bg-spa-soft px-3.5 py-1.5 rounded-full text-xs font-semibold text-spa-sage" id="status_active_part">
                          Právě masírujeme: <span className="font-extrabold">{activeStep.routineName}</span>
                        </div>
                        <p className="text-xs text-gray-500 mt-2 font-medium" id="step_out_of_total">
                          Hmat {activeStep.stepId} z {activePartTotalSteps.length} • Celkový krok v plánu: {currentStepIndex + 1}/{sessionSteps.length}
                        </p>
                      </div>

                      {/* Giant Step Title */}
                      <div className="space-y-2">
                        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-serif text-spa-dark tracking-tight leading-tight" id="active_step_display_title">
                          {activeStep.stepName}
                        </h2>
                        {activeStep.stepTip && includeTips && (
                          <p className="text-md sm:text-lg italic text-spa-sage font-serif max-w-xl mx-auto lg:mx-0 leading-relaxed" id="active_step_instructional_tip">
                            &quot;{activeStep.stepTip}&quot;
                          </p>
                        )}
                      </div>

                      {/* Explicit Partition notes for Abdomen or important areas */}
                      {activeRoutine?.notes && activeRoutine.notes.length > 0 && activeStep.stepId === 1 && (
                        <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-left text-xs max-w-xl mx-auto lg:mx-0" id="critical_routine_warning">
                          <p className="font-bold text-amber-900 flex items-center gap-1">
                            <Info className="h-4 w-4 shrink-0 text-amber-700" /> Důležité pravidlo k partii:
                          </p>
                          <ul className="list-disc list-inside mt-1 text-amber-800 font-medium pl-1">
                            {activeRoutine.notes.map((note, i) => (
                              <li key={i}>{note}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Moving info / Next Step preview */}
                      <div className="pt-2 border-t border-spa-soft max-w-xl mx-auto lg:mx-0" id="next_step_preview">
                        {currentStepIndex + 1 < sessionSteps.length ? (
                          <p className="text-xs text-gray-400 font-medium flex items-center justify-center lg:justify-start gap-1">
                            <span>Následující úkon:</span>
                            <strong className="text-spa-sage font-bold font-serif">{sessionSteps[currentStepIndex + 1].stepName}</strong>
                            {sessionSteps[currentStepIndex + 1].routineId !== activeStep.routineId && (
                              <span className="text-spa-gold text-[10px] uppercase font-bold ml-1 bg-spa-soft px-1.5 py-0.5 rounded">
                                ({sessionSteps[currentStepIndex + 1].routineName})
                              </span>
                            )}
                          </p>
                        ) : (
                          <p className="text-xs text-emerald-600 font-semibold">
                            Toto je poslední hmat této masážní sestavy!
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="py-8" id="empty_step_detail">Sestavuji časové segmenty...</div>
                  )}
                </div>
              </div>

              {/* Interactive Dashboard Control center */}
              <div className="mt-8 bg-spa-cream rounded-2xl border border-spa-soft p-4 sm:p-6 shadow-md" id="control_centre">
                <div className="flex flex-col md:flex-row justify-between items-center gap-6" id="control_centre_panel">
                  
                  {/* Left segment: Secondary parameters read out */}
                  <div className="flex items-center justify-center gap-6 text-xs text-gray-500 font-medium shrink-0 w-full md:w-auto" id="secondary_readout_times">
                    <div>
                      <span className="block text-gray-400 uppercase tracking-widest text-[9px]">Celý rituál zbývá</span>
                      <strong className="text-base text-spa-dark font-mono block">{formatTime(totalRemainingSeconds)}</strong>
                    </div>
                    <div className="h-8 w-px bg-spa-soft"></div>
                    <div>
                      <span className="block text-gray-400 uppercase tracking-widest text-[9px]">Aktivní partie zbývá</span>
                      <strong className="text-base text-spa-dark font-mono block">{formatTime(activePartRemainingSeconds)}</strong>
                    </div>
                  </div>

                  {/* Middle Segment: Tactile control buttons (Play, Pause, Skip, Repeat) */}
                  <div className="flex items-center justify-center gap-4 w-full md:w-auto" id="tactile_buttons_block">
                    {/* Back 1 step button */}
                    <button
                      onClick={() => executeGoToStep(currentStepIndex - 1)}
                      disabled={currentStepIndex === 0}
                      className="p-3 mr-1 bg-spa-soft text-spa-dark hover:bg-spa-sage/10 disabled:opacity-35 rounded-full transition-colors shadow-sm cursor-pointer"
                      title="Předchozí hmat"
                      id="tactile_prev_btn"
                    >
                      <SkipBack className="h-5 w-5" />
                    </button>

                    {/* Master Play/Pause toggler */}
                    <button
                      onClick={() => {
                        if (isPaused) {
                          handleResumeSession();
                        } else {
                          setIsPaused(true);
                          speakCzech("Pauza", { voiceURI: selectedVoiceURI, rate: 1.1, volume: speechVolume });
                        }
                      }}
                      className={`p-5 rounded-full transition-all shadow-md transform text-spa-cream hover:scale-105 cursor-pointer ${
                        isPaused ? "bg-spa-gold" : "bg-spa-sage"
                      }`}
                      title={isPaused ? "Pokračovat" : "Pozastavit"}
                      id="tactile_play_pause_btn"
                    >
                      {isPaused ? (
                        <Play className="h-7 w-7 fill-spa-cream" />
                      ) : (
                        <Pause className="h-7 w-7 fill-spa-cream" />
                      )}
                    </button>

                    {/* Forward 1 step button */}
                    <button
                      onClick={() => executeGoToStep(currentStepIndex + 1)}
                      disabled={currentStepIndex === sessionSteps.length - 1}
                      className="p-3 ml-1 bg-spa-soft text-spa-dark hover:bg-spa-sage/10 disabled:opacity-35 rounded-full transition-colors shadow-sm cursor-pointer"
                      title="Další hmat"
                      id="tactile_next_btn"
                    >
                      <SkipForward className="h-5 w-5" />
                    </button>

                    {/* Repeat audio guidance descriptor */}
                    <button
                      onClick={() => {
                        if (activeStep) {
                          const desc = `${activeStep.stepName}.`;
                          speakCzech(desc, {
                            voiceURI: selectedVoiceURI,
                            rate: speechRate,
                            pitch: speechPitch,
                            volume: speechVolume
                          });
                        }
                      }}
                      className="p-3 ml-2 hover:bg-spa-soft border border-spa-soft rounded-full transition-colors font-semibold shadow-sm cursor-pointer"
                      title="Opakovat instrukci"
                      id="tactile_repeat_btn"
                    >
                      <RotateCcw className="h-4 w-4 text-spa-sage" />
                    </button>
                  </div>

                  {/* Right Segment: Active features widget (Mic Command glowing badge) */}
                  <div className="flex items-center justify-center gap-3 shrink-0 w-full md:w-auto" id="indicators_segment">
                    
                    {/* Hands free Mic listener active block */}
                    {voiceControlEnabled ? (
                      <div 
                        onClick={() => {
                          voiceController.toggleListening();
                        }}
                        className={`flex items-center gap-2 p-2 px-3.5 rounded-full border cursor-pointer select-none transition-all ${
                          voiceController.isListening
                            ? "bg-emerald-50 text-emerald-800 border-emerald-300 animate-pulse"
                            : "bg-red-50 text-red-800 border-red-200"
                        }`}
                        title={voiceController.isListening ? "Naslouchám české příkazy. Kliknutím vypnete." : "Hlasové ovládání pozastaveno. Kliknutím spustíte."}
                        id="runtime_mic_indicator"
                      >
                        {voiceController.isListening ? (
                          <>
                            <Mic className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">
                              Bezdotyková: Aktivní
                            </span>
                          </>
                        ) : (
                          <>
                            <MicOff className="h-4.5 w-4.5 text-red-600 shrink-0" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">
                              Bezdotyková: Vypnuto
                            </span>
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="p-2 px-3 bg-spa-soft border border-spa-sage/10 text-gray-400 rounded-full text-[10px] font-bold tracking-wider uppercase">
                        Hlasové řízení neaktivní
                      </div>
                    )}
                  </div>

                </div>

                {/* Sub banner for hearing commands feedback */}
                {voiceControlEnabled && voiceController.isListening && (
                  <div className="mt-4 pt-2 border-t border-dashed border-spa-soft flex justify-between items-center text-[10px] font-medium text-spa-sage/80" id="hands_free_sub_banner">
                    <span className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                      Řekněte nahlas: <strong>&quot;pauza&quot;</strong>, <strong>&quot;pokračovat&quot;</strong>, <strong>&quot;další&quot;</strong>, <strong>&quot;zpět&quot;</strong> nebo <strong>&quot;opakovat&quot;</strong>
                    </span>
                    {voiceController.lastCommand && (
                      <span className="font-mono bg-spa-soft px-2 py-0.5 rounded text-spa-dark">
                        Naposledy slyšeno: <strong>&quot;{voiceController.lastCommand}&quot;</strong>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* FOOTER BAR */}
      <footer className="border-t border-spa-soft py-4 px-6 bg-spa-cream text-center text-xs text-gray-400 shrink-0" id="main_footer">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
          <p id="footer_copyright">
            Masérské Sestavy Celého Těla • Hlasový řidič času a hmatů © 2026.
          </p>
          <p className="flex items-center gap-1 font-serif text-spa-sage" id="footer_quote">
            Uklidněte své ruce a vnímejte hmat.
          </p>
        </div>
      </footer>

      {showScrollTopBtn && (
        <button
          onClick={() => {
            const element = document.getElementById("routines_catalog");
            if (element) {
              element.scrollIntoView({ behavior: "smooth", block: "start" });
            } else {
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
          className="fixed bottom-6 right-6 p-3 sm:p-4 bg-spa-sage text-spa-cream rounded-full shadow-lg hover:bg-spa-dark hover:scale-105 transition-all z-50 flex items-center justify-center gap-1.5 cursor-pointer border border-spa-soft/20 group"
          title="Zpět nahoru na Knihovnu"
          id="floating_back_to_library_btn"
        >
          <ArrowUp className="h-5 w-5 animate-bounce" style={{ animationDuration: '2s' }} />
          <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-300 ease-out whitespace-nowrap text-xs font-semibold pl-0 group-hover:pl-1">
            Zpět ke knihovně
          </span>
        </button>
      )}
    </div>
  );
}
