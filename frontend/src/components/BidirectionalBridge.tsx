import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Play, Square, ArrowLeftRight, Sparkles, RotateCcw } from 'lucide-react';
import { HandVisual } from './HandVisual';
import {
  CONVERSATION_PRESETS,
  parseTextToSignSequence,
  BidirectionalSignStep,
} from '../utils/islLanguage';
import { playRecognitionSound } from '../services/sound';

export const BidirectionalBridge: React.FC = () => {
  const [inputText, setInputText] = useState<string>('Namaste, please take water');
  const [steps, setSteps] = useState<BidirectionalSignStep[]>(() =>
    parseTextToSignSequence('Namaste, please take water')
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  // Voice-to-ISL SpeechRecognition
  const [isListening, setIsListening] = useState<boolean>(false);
  const [speechInputSupported, setSpeechInputSupported] = useState<boolean>(false);
  const recognitionRef = useRef<any>(null);
  const playbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechInputSupported(false);
      return;
    }

    setSpeechInputSupported(true);
    const recognizer = new SpeechRecognition();
    recognizer.continuous = false;
    recognizer.interimResults = true;
    recognizer.lang = 'en-IN';

    recognizer.onresult = (event: any) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript;
      }
      setInputText(combined);
      setSteps(parseTextToSignSequence(combined));
    };

    recognizer.onerror = () => {
      setIsListening(false);
    };

    recognizer.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognizer;

    return () => {
      try {
        recognizer.stop();
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (playbackTimerRef.current !== null) {
        window.clearInterval(playbackTimerRef.current);
      }
    };
  }, []);

  const stopPlayback = () => {
    if (playbackTimerRef.current !== null) {
      window.clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
    setIsPlaying(false);
  };

  const handleTextChange = (value: string) => {
    stopPlayback();
    setInputText(value);
    setSteps(parseTextToSignSequence(value));
    setActiveIndex(0);
  };

  const playSequence = (overrideSteps?: BidirectionalSignStep[]) => {
    const targetSteps = overrideSteps ?? steps;
    if (targetSteps.length === 0) return;

    stopPlayback();
    setIsPlaying(true);
    setActiveIndex(0);
    playRecognitionSound('lock');

    if (targetSteps.length === 1) {
      playbackTimerRef.current = window.setTimeout(() => {
        setIsPlaying(false);
      }, 1500);
      return;
    }

    let idx = 0;
    playbackTimerRef.current = window.setInterval(() => {
      idx += 1;
      if (idx >= targetSteps.length) {
        stopPlayback();
        setActiveIndex(0);
      } else {
        setActiveIndex(idx);
        playRecognitionSound('lock');
      }
    }, 1350);
  };

  const toggleMic = () => {
    if (!recognitionRef.current) return;
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      stopPlayback();
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
    }
  };

  const activeStep = steps[activeIndex] || steps[0] || null;

  return (
    <div className="mt-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs dark:shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30">
              <ArrowLeftRight className="w-3 h-3" />
              <span>Two-Way Communication Bridge</span>
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Hearing → Deaf: Reply in ISL Gestures
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Speak or type in English / Hinglish to convert replies into step-by-step Indian Sign Language visual sequences.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {!isPlaying ? (
            <button
              onClick={() => playSequence()}
              disabled={steps.length === 0}
              className="flex items-center space-x-2 bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-600 hover:to-teal-600 text-slate-950 font-semibold px-4 py-2 rounded-xl text-xs transition-all disabled:opacity-40 shadow-xs"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Play Sign Sequence</span>
            </button>
          ) : (
            <button
              onClick={stopPlayback}
              className="flex items-center space-x-2 bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30 px-4 py-2 rounded-xl text-xs font-semibold transition-all"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop Playback</span>
            </button>
          )}
        </div>
      </div>

      {/* Input & Mic Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5 mb-4">
        <div className="relative flex-1">
          <input
            type="text"
            value={inputText}
            onChange={(e) => handleTextChange(e.target.value)}
            placeholder="Type or speak reply (e.g. Namaste, please help, thank you)..."
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-teal-500"
          />
        </div>

        {speechInputSupported && (
          <button
            onClick={toggleMic}
            className={`inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
              isListening
                ? 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/40 animate-pulse'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-teal-600 dark:text-teal-400" />}
            <span>{isListening ? 'Listening...' : 'Speak Reply'}</span>
          </button>
        )}

        <button
          onClick={() => handleTextChange('')}
          disabled={!inputText}
          title="Clear reply"
          className="inline-flex items-center justify-center px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:border-slate-700 disabled:opacity-40"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Conversation Presets */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center space-x-1">
          <Sparkles className="w-3 h-3 text-teal-600 dark:text-teal-400" />
          <span>Quick Replies:</span>
        </span>
        {CONVERSATION_PRESETS.map((preset) => (
          <button
            key={preset.label}
            onClick={() => {
              const parsed = parseTextToSignSequence(preset.text);
              setInputText(preset.text);
              setSteps(parsed);
              setActiveIndex(0);
              playSequence(parsed);
            }}
            className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 hover:border-teal-300 dark:bg-slate-800/80 dark:hover:bg-teal-500/15 dark:text-slate-300 dark:hover:text-teal-300 dark:border-slate-700 transition-colors"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Visual ISL Playback Stage */}
      {steps.length === 0 ? (
        <div className="bg-slate-50 dark:bg-slate-950/60 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
          No matching vocabulary keywords detected yet. Try keywords like <strong>Namaste, Thank you, Please, Help, Water, Food, Good, Bad, Yes, No, Mother, Father, Peace, Stop</strong>.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Active Spotlight Gesture */}
          {activeStep && (
            <div className="lg:col-span-4 bg-gradient-to-br from-teal-50/80 to-cyan-50/70 dark:from-slate-950 dark:to-teal-950/30 border-2 border-teal-400/60 dark:border-teal-500/50 rounded-2xl p-4 text-center shadow-sm">
              <div className="flex items-center justify-between text-[11px] font-mono text-teal-700 dark:text-teal-300 mb-2">
                <span>{isPlaying ? 'PLAYING GESTURE' : 'SELECTED SIGN'}</span>
                <span>
                  Step {activeIndex + 1} / {steps.length}
                </span>
              </div>
              <HandVisual signName={activeStep.signName} className="w-full h-40 mb-3" />
              <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                {activeStep.displayName}
              </div>
              <div className="text-xs font-medium text-teal-700 dark:text-teal-300 mt-0.5">
                {activeStep.hindiText}
              </div>
            </div>
          )}

          {/* Sequence Timeline Strip */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {steps.map((step, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={`${step.signName}-${idx}`}
                  onClick={() => {
                    stopPlayback();
                    setActiveIndex(idx);
                  }}
                  className={`text-left rounded-xl p-2.5 border transition-all ${
                    isCurrent
                      ? 'bg-teal-50 border-teal-500 ring-2 ring-teal-400/30 dark:bg-teal-500/15 dark:border-teal-400 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400 mb-1.5">
                    <span>#{idx + 1}</span>
                    <span className="truncate max-w-[70px]">"{step.matchedPhrase}"</span>
                  </div>
                  <HandVisual signName={step.signName} className="w-full h-20 mb-2" showEmoji={false} />
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {step.displayName}
                  </div>
                  <div className="text-[11px] text-teal-700 dark:text-teal-400 truncate">
                    {step.hindiText}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
