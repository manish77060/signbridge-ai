import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Camera, CameraOff, Volume2, VolumeX, Plus, Trash2,
  Copy, Check, AlertCircle, Sparkles, Sliders, Cpu, Languages, Eye
} from 'lucide-react';
import { api } from '../services/api';
import { PredictionResult, Landmark } from '../types';
import { useSpeech } from '../hooks/useSpeech';
import { getMediaPipe } from '../services/mediapipeLoader';
import { HandVisual } from '../components/HandVisual';
import { BidirectionalBridge } from '../components/BidirectionalBridge';
import { playRecognitionSound, getSpokenTextForSign } from '../services/sound';
import { drawHandSkeleton } from '../utils/handDrawing';
import {
  ISL_SIGN_CATALOG,
  ISLSignMeta,
  OutputLanguage,
  composeNaturalSentence,
  getLocalizedSignText,
  getMetaForSign,
} from '../utils/islLanguage';

const AUTO_ADD_HOLD_MS = 1000;
const AUTO_SPEAK_HOLD_MS = 400;
const INFERENCE_INTERVAL_MS = 120;

export const LiveTranslator: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Camera & MediaPipe State
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [fps, setFps] = useState<number>(0);

  // Prediction & Telemetry State
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [rttMs, setRttMs] = useState<number>(0);
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.45);
  const [handDetected, setHandDetected] = useState<boolean>(false);

  // Voice, Bilingual & XAI Controls
  const [autoSpeakSign, setAutoSpeakSign] = useState<boolean>(true);
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState<boolean>(true);
  const [outputLang, setOutputLang] = useState<OutputLanguage>('en');
  const [showXaiPanel, setShowXaiPanel] = useState<boolean>(true);
  const [smartPhraseMode, setSmartPhraseMode] = useState<boolean>(true);
  const [previewSign, setPreviewSign] = useState<ISLSignMeta | null>(null);

  // Sentence Builder State
  const [sentenceWords, setSentenceWords] = useState<string[]>([]);
  const [sentenceText, setSentenceText] = useState<string>('');
  const [autoAddEnabled, setAutoAddEnabled] = useState<boolean>(false);
  const [autoAddProgress, setAutoAddProgress] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);

  // Speech Hook
  const {
    speak, stop, isSpeaking, voices, selectedVoice, setSelectedVoice,
    rate, setRate, pitch, setPitch
  } = useSpeech();

  // High-performance refs (keeps MediaPipe onResults callback stable without stale closures)
  const confidenceThresholdRef = useRef<number>(confidenceThreshold);
  const autoAddRef = useRef<boolean>(autoAddEnabled);
  const autoSpeakSignRef = useRef<boolean>(autoSpeakSign);
  const soundEffectsRef = useRef<boolean>(soundEffectsEnabled);
  const outputLangRef = useRef<OutputLanguage>(outputLang);
  const speakRef = useRef(speak);

  const isInferencingRef = useRef<boolean>(false);
  const lastSignRef = useRef<string | null>(null);
  const lastAutoAddedSignRef = useRef<string | null>(null);
  const stableStartTimeRef = useRef<number>(0);

  const lastSpokenSignRef = useRef<string | null>(null);
  const lastSpokenTimeRef = useRef<number>(0);
  const signHoldStartTimeRef = useRef<number>(0);
  const currentCandidateSignRef = useRef<string | null>(null);

  const mpHandsRef = useRef<any>(null);
  const mpCameraRef = useRef<any>(null);
  const lastInferenceTimeRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const lastFpsUpdateRef = useRef<number>(Date.now());

  useEffect(() => {
    confidenceThresholdRef.current = confidenceThreshold;
  }, [confidenceThreshold]);

  useEffect(() => {
    autoAddRef.current = autoAddEnabled;
    if (!autoAddEnabled) setAutoAddProgress(0);
  }, [autoAddEnabled]);

  useEffect(() => {
    autoSpeakSignRef.current = autoSpeakSign;
  }, [autoSpeakSign]);

  useEffect(() => {
    soundEffectsRef.current = soundEffectsEnabled;
  }, [soundEffectsEnabled]);

  useEffect(() => {
    outputLangRef.current = outputLang;
  }, [outputLang]);

  useEffect(() => {
    speakRef.current = speak;
  }, [speak]);

  // Keep sentence text synchronized with word chips and smart phrase / language setting
  useEffect(() => {
    if (sentenceWords.length === 0) {
      setSentenceText('');
      return;
    }
    if (smartPhraseMode) {
      setSentenceText(composeNaturalSentence(sentenceWords, outputLang));
    } else {
      const localized = sentenceWords.map((w) => getLocalizedSignText(w, outputLang));
      setSentenceText(localized.join(' '));
    }
  }, [sentenceWords, outputLang, smartPhraseMode]);

  // Handle MediaPipe Landmark Results (Lightweight, 60 FPS non-blocking render loop)
  const onResults = useCallback((results: any) => {
    frameCountRef.current += 1;
    const now = Date.now();
    if (now - lastFpsUpdateRef.current >= 1000) {
      setFps(frameCountRef.current);
      frameCountRef.current = 0;
      lastFpsUpdateRef.current = now;
    }

    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      setHandDetected(true);
      const landmarks = results.multiHandLandmarks[0];

      // Instant 60 FPS skeleton rendering
      drawHandSkeleton(ctx, landmarks, canvas.width, canvas.height);

      // Decoupled asynchronous server prediction
      if (now - lastInferenceTimeRef.current >= INFERENCE_INTERVAL_MS && !isInferencingRef.current) {
        lastInferenceTimeRef.current = now;
        isInferencingRef.current = true;
        const reqStart = performance.now();

        const lms: Landmark[] = landmarks.map((lm: any) => ({
          x: lm.x,
          y: lm.y,
          z: lm.z,
          visibility: lm.visibility,
        }));

        api.predict(lms, confidenceThresholdRef.current)
          .then((res) => {
            setRttMs(Math.round(performance.now() - reqStart));
            setPrediction(res);

            const isRecognized =
              res.is_valid &&
              Boolean(res.display_name) &&
              res.display_name !== 'Sign not recognized' &&
              res.display_name !== 'Awaiting Gesture...';

            // 1. Auto-Voice Announce
            if (isRecognized) {
              const activeLang = outputLangRef.current;
              const spokenWord =
                activeLang === 'hi'
                  ? getLocalizedSignText(res.sign || res.display_name, 'hi')
                  : getSpokenTextForSign(res.display_name);

              if (res.display_name === currentCandidateSignRef.current) {
                const holdDuration = Date.now() - signHoldStartTimeRef.current;
                const isNewSign = spokenWord !== lastSpokenSignRef.current;
                const cooldownElapsed = Date.now() - lastSpokenTimeRef.current >= 2800;

                if (holdDuration >= AUTO_SPEAK_HOLD_MS && (isNewSign || cooldownElapsed)) {
                  if (soundEffectsRef.current) {
                    playRecognitionSound('beep');
                  }
                  if (autoSpeakSignRef.current) {
                    speakRef.current(spokenWord, activeLang);
                  }
                  lastSpokenSignRef.current = spokenWord;
                  lastSpokenTimeRef.current = Date.now();
                }
              } else {
                currentCandidateSignRef.current = res.display_name;
                signHoldStartTimeRef.current = Date.now();
              }
            } else {
              currentCandidateSignRef.current = null;
              signHoldStartTimeRef.current = Date.now();
            }

            // 2. Auto-add logic: trigger if sign is held steadily for AUTO_ADD_HOLD_MS
            if (autoAddRef.current && isRecognized) {
              if (res.display_name === lastSignRef.current) {
                const heldMs = Date.now() - stableStartTimeRef.current;
                const pct = Math.min(100, Math.round((heldMs / AUTO_ADD_HOLD_MS) * 100));
                setAutoAddProgress(pct);

                if (heldMs >= AUTO_ADD_HOLD_MS && lastAutoAddedSignRef.current !== res.display_name) {
                  setSentenceWords((prev) => [...prev, res.display_name]);
                  lastAutoAddedSignRef.current = res.display_name;
                  stableStartTimeRef.current = Date.now();
                  setAutoAddProgress(0);
                  if (soundEffectsRef.current) {
                    playRecognitionSound('lock');
                  }
                }
              } else {
                lastSignRef.current = res.display_name;
                stableStartTimeRef.current = Date.now();
                setAutoAddProgress(0);
              }
            } else {
              stableStartTimeRef.current = Date.now();
              setAutoAddProgress(0);
              if (!res.is_valid) {
                lastAutoAddedSignRef.current = null;
              }
            }
          })
          .catch(() => {})
          .finally(() => {
            isInferencingRef.current = false;
          });
      }
    } else {
      setHandDetected(false);
      lastSignRef.current = null;
      currentCandidateSignRef.current = null;
      lastSpokenSignRef.current = null;
      stableStartTimeRef.current = Date.now();
      setAutoAddProgress(0);
    }
  }, []);

  // Start Camera
  const startCamera = async () => {
    setCameraError(null);
    try {
      const { Hands: HandsConstructor, Camera: CameraConstructor } = await getMediaPipe();

      if (!mpHandsRef.current) {
        const hands = new HandsConstructor({
          locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
        });
        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 0,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
        hands.onResults(onResults);
        mpHandsRef.current = hands;
      }

      if (videoRef.current) {
        const camera = new CameraConstructor(videoRef.current, {
          onFrame: async () => {
            if (videoRef.current && mpHandsRef.current) {
              await mpHandsRef.current.send({ image: videoRef.current });
            }
          },
          width: 640,
          height: 480,
        });
        await camera.start();
        mpCameraRef.current = camera;
        setIsCameraActive(true);
      }
    } catch (err: any) {
      console.error('Camera startup error:', err);
      setCameraError(err.message || 'Unable to access webcam. Please verify permissions.');
      setIsCameraActive(false);
    }
  };

  // Stop Camera
  const stopCamera = () => {
    if (mpCameraRef.current) {
      mpCameraRef.current.stop();
      mpCameraRef.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setIsCameraActive(false);
    setPrediction(null);
    setHandDetected(false);
    setAutoAddProgress(0);
    lastSpokenSignRef.current = null;
    currentCandidateSignRef.current = null;
    stop();
    api.resetSmoothing();
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Add word to sentence
  const handleAddWord = (word: string) => {
    if (!word || word === 'Sign not recognized' || word === 'No Hand Detected') return;
    setSentenceWords((prev) => [...prev, word]);
    api.addHistory({
      sign_name: prediction?.sign || word,
      display_name: word,
      confidence: prediction?.confidence || 0.9,
      was_valid: true,
      sentence_context: sentenceWords.concat(word).join(' '),
    }).catch(() => {});
  };

  const handleRemoveWord = (index: number) => {
    setSentenceWords((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCopySentence = () => {
    if (!sentenceText) return;
    navigator.clipboard.writeText(sentenceText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const recognizedMeta =
    prediction?.sign && prediction.is_valid ? getMetaForSign(prediction.sign) : undefined;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Title & Banner */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200 dark:bg-teal-500/20 dark:text-teal-300 dark:border-teal-500/30">
                Core Module
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                15 ISL Classes • Bidirectional EN / हिन्दी
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
              Live Sign Translator
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-1 max-w-2xl">
              Real-time Indian Sign Language gesture recognition via client-side MediaPipe landmark extraction
              and server-side 79-D invariant feature classification.
            </p>
          </div>

          {/* Quick Actions & Output Language Switch */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1 shadow-2xs text-xs">
              <Languages className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 mx-2" />
              <button
                onClick={() => setOutputLang('en')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                  outputLang === 'en'
                    ? 'bg-teal-500 text-slate-950'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                English
              </button>
              <button
                onClick={() => setOutputLang('hi')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                  outputLang === 'hi'
                    ? 'bg-teal-500 text-slate-950'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                हिन्दी
              </button>
            </div>

            {!isCameraActive ? (
              <button
                onClick={startCamera}
                className="flex items-center space-x-2 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-slate-950 font-semibold px-5 py-2.5 rounded-xl shadow-md shadow-teal-500/25 transition-all transform active:scale-95"
              >
                <Camera className="w-5 h-5" />
                <span>Start Camera</span>
              </button>
            ) : (
              <button
                onClick={stopCamera}
                className="flex items-center space-x-2 bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-500/30 font-semibold px-5 py-2.5 rounded-xl transition-all transform active:scale-95"
              >
                <CameraOff className="w-5 h-5" />
                <span>Stop Camera</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid: Webcam Preview & Real-Time Recognition HUD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Webcam & Skeleton Overlay (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[4/3] bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl flex items-center justify-center">
            <video
              ref={videoRef}
              className={`w-full h-full object-cover transform -scale-x-100 ${!isCameraActive ? 'hidden' : ''}`}
              playsInline
              muted
            />
            <canvas
              ref={canvasRef}
              className={`absolute inset-0 w-full h-full object-cover transform -scale-x-100 pointer-events-none ${!isCameraActive ? 'hidden' : ''}`}
            />

            {!isCameraActive && (
              <div className="text-center p-8 max-w-md">
                <div className="w-16 h-16 rounded-2xl bg-slate-800/80 border border-slate-700 mx-auto flex items-center justify-center mb-4 text-teal-400">
                  <Camera className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">Webcam Feed Inactive</h3>
                <p className="text-sm text-slate-400 mb-6">
                  Click the button below to grant camera access and begin recognizing Indian Sign Language gestures in real-time.
                </p>
                <button
                  onClick={startCamera}
                  className="inline-flex items-center space-x-2 bg-teal-500 hover:bg-teal-600 text-slate-950 font-semibold px-6 py-2.5 rounded-xl shadow-lg shadow-teal-500/20 transition-all"
                >
                  <Camera className="w-4 h-4" />
                  <span>Launch Camera</span>
                </button>
              </div>
            )}

            {cameraError && (
              <div className="absolute inset-x-4 top-4 bg-rose-950/90 border border-rose-500/50 rounded-xl p-4 text-rose-200 text-xs flex items-center space-x-3 backdrop-blur-md">
                <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
                <div>
                  <strong className="block font-medium">Camera Access Failed</strong>
                  <span>{cameraError}</span>
                </div>
              </div>
            )}

            {isCameraActive && (
              <>
                <div className="absolute top-4 left-4 flex items-center space-x-2">
                  <div className="flex items-center space-x-1.5 bg-slate-950/80 backdrop-blur-md border border-slate-700/80 rounded-lg px-2.5 py-1 text-xs">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                    <span className="font-mono text-slate-200 uppercase font-semibold text-[11px]">LIVE</span>
                  </div>
                  <div className="bg-slate-950/80 backdrop-blur-md border border-slate-700/80 rounded-lg px-2.5 py-1 text-[11px] font-mono text-slate-300">
                    {fps} FPS
                  </div>
                </div>

                <div className="absolute top-4 right-4">
                  <div
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border backdrop-blur-md flex items-center space-x-1.5 ${
                      handDetected
                        ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/30'
                        : 'bg-slate-950/80 text-slate-400 border-slate-700'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${handDetected ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                    <span>{handDetected ? 'Hand Tracked' : 'No Hand Detected'}</span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Video Controls & Sensitivity Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center space-x-3 text-xs text-slate-700 dark:text-slate-300">
              <Sliders className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>
                Confidence Threshold: <strong>{(confidenceThreshold * 100).toFixed(0)}%</strong>
              </span>
              <input
                type="range"
                min="0.40"
                max="0.90"
                step="0.05"
                value={confidenceThreshold}
                onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                className="w-28 accent-teal-600 cursor-pointer"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center space-x-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoSpeakSign}
                  onChange={(e) => setAutoSpeakSign(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-teal-600 focus:ring-teal-500 bg-white dark:bg-slate-800"
                />
                <Volume2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>Auto-Speak</span>
              </label>

              <label className="flex items-center space-x-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={soundEffectsEnabled}
                  onChange={(e) => setSoundEffectsEnabled(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-teal-600 focus:ring-teal-500 bg-white dark:bg-slate-800"
                />
                <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>Chime</span>
              </label>

              <label className="flex items-center space-x-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoAddEnabled}
                  onChange={(e) => setAutoAddEnabled(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-teal-600 focus:ring-teal-500 bg-white dark:bg-slate-800"
                />
                <span>Auto-Add (1s)</span>
              </label>

              <label className="flex items-center space-x-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showXaiPanel}
                  onChange={(e) => setShowXaiPanel(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-teal-600 focus:ring-teal-500 bg-white dark:bg-slate-800"
                />
                <Cpu className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span>XAI View</span>
              </label>
            </div>
          </div>

          {autoAddEnabled && isCameraActive && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-600 dark:text-slate-400">Auto-Add Hold Stability:</span>
              <div className="flex-1 bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-teal-500 to-emerald-500 h-full transition-all duration-100"
                  style={{ width: `${autoAddProgress}%` }}
                />
              </div>
              <span className="font-mono font-semibold text-teal-700 dark:text-teal-400 w-10 text-right">
                {autoAddProgress}%
              </span>
            </div>
          )}
        </div>

        {/* Right Column: AI Gesture Recognition HUD (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Main Recognition Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs dark:shadow-xl relative overflow-hidden">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
              <span className="uppercase tracking-wider font-semibold">Predicted ISL Sign</span>
              <div className="flex items-center space-x-1.5">
                {isSpeaking && (
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-teal-50 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-500/30 animate-pulse">
                    <Volume2 className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                    <span>Speaking</span>
                  </span>
                )}
                {prediction?.latency_ms ? (
                  <span
                    title="Server ML inference time"
                    className="font-mono text-[11px] text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-500/10 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-500/20"
                  >
                    ML {prediction.latency_ms.toFixed(1)}ms
                  </span>
                ) : null}
                {rttMs > 0 && isCameraActive ? (
                  <span
                    title="End-to-end network round-trip latency"
                    className="font-mono text-[11px] text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700"
                  >
                    RTT {rttMs}ms
                  </span>
                ) : null}
              </div>
            </div>

            {/* Recognized Word & Hand Visual Image */}
            <div className="my-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center space-x-2">
                  <span>{prediction?.display_name || 'Awaiting Gesture...'}</span>
                </div>
                {recognizedMeta && (
                  <div className="text-sm font-semibold text-cyan-700 dark:text-cyan-300 mt-0.5">
                    {recognizedMeta.hindiText} ({recognizedMeta.hinglishText})
                  </div>
                )}
                <p
                  className={`text-xs mt-1.5 font-medium ${
                    prediction?.is_valid
                      ? 'text-teal-600 dark:text-teal-400 font-semibold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {prediction?.status || 'Start camera and present an ISL hand sign'}
                </p>
              </div>

              {prediction?.sign &&
                prediction.sign !== 'NO_HAND' &&
                prediction.sign !== 'UNKNOWN' &&
                prediction.sign !== 'ERROR' && (
                  <div className="w-16 h-16 rounded-xl bg-slate-50 dark:bg-slate-950 border border-teal-500/40 overflow-hidden p-1 flex-shrink-0 shadow-sm flex items-center justify-center">
                    <HandVisual signName={prediction.sign} className="w-full h-full" showEmoji={false} />
                  </div>
                )}
            </div>

            {/* Confidence Bar */}
            <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800/80">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Prediction Confidence</span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                  {prediction ? `${(prediction.confidence * 100).toFixed(1)}%` : '0.0%'}
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${
                    !prediction || !prediction.is_valid
                      ? 'bg-slate-300 dark:bg-slate-700'
                      : prediction.confidence >= 0.85
                      ? 'bg-gradient-to-r from-teal-500 to-emerald-500'
                      : 'bg-teal-500'
                  }`}
                  style={{ width: `${prediction ? Math.min(prediction.confidence * 100, 100) : 0}%` }}
                />
              </div>
            </div>

            {/* Top Class Probabilities Distribution */}
            {prediction && prediction.probabilities && Object.keys(prediction.probabilities).length > 0 && (
              <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800/80">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 block mb-2.5">
                  Top Class Probabilities
                </span>
                <div className="space-y-2">
                  {Object.entries(prediction.probabilities).map(([name, prob]) => (
                    <div key={name} className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-300 truncate max-w-[180px]">{name}</span>
                      <div className="flex items-center space-x-2">
                        <div className="w-20 bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-teal-500 dark:bg-teal-400/80 h-full rounded-full"
                            style={{ width: `${prob * 100}%` }}
                          />
                        </div>
                        <span className="font-mono text-slate-500 dark:text-slate-400 text-[11px] w-10 text-right">
                          {(prob * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Add to Sentence Button */}
            <div className="mt-6 flex space-x-2">
              <button
                disabled={!prediction || !prediction.is_valid || prediction.display_name === 'Sign not recognized'}
                onClick={() => handleAddWord(prediction!.display_name)}
                className="flex-1 flex items-center justify-center space-x-2 bg-teal-50 hover:bg-teal-100 border border-teal-300 text-teal-800 dark:bg-teal-500/15 dark:hover:bg-teal-500/25 dark:border-teal-500/40 dark:text-teal-300 font-semibold py-2.5 px-4 rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Add Word to Sentence</span>
              </button>

              <button
                disabled={!prediction || !prediction.is_valid}
                onClick={() => {
                  if (!prediction) return;
                  const txt =
                    outputLang === 'hi'
                      ? getLocalizedSignText(prediction.sign || prediction.display_name, 'hi')
                      : getSpokenTextForSign(prediction.display_name);
                  speak(txt, outputLang);
                }}
                title="Speak Word"
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:border-slate-700 p-2.5 rounded-xl transition-all disabled:opacity-40"
              >
                <Volume2 className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              </button>
            </div>
          </div>

          {/* Live Explainable AI (XAI) 79-D Geometry Telemetry Card */}
          {showXaiPanel && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <Cpu className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    Live XAI 79-D Geometry
                  </span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30">
                  Wrist & Scale Invariant
                </span>
              </div>

              {prediction?.feature_telemetry ? (
                <div className="space-y-2.5">
                  {Object.entries(prediction.feature_telemetry.finger_extensions).map(([finger, ratio]) => {
                    const pct = Math.min(100, Math.max(8, Math.round((ratio / 2.2) * 100)));
                    return (
                      <div key={finger} className="flex items-center justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-400 w-14">{finger}</span>
                        <div className="flex-1 mx-2 bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-purple-500 to-cyan-500 h-full rounded-full transition-all duration-150"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 w-12 text-right">
                          {ratio.toFixed(2)}x
                        </span>
                      </div>
                    );
                  })}

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] font-mono">
                    <div className="bg-slate-50 dark:bg-slate-950 rounded-lg p-2 text-center border border-slate-200 dark:border-slate-800">
                      <span className="text-slate-400 block text-[10px]">Openness</span>
                      <strong className="text-slate-800 dark:text-slate-200">
                        {prediction.feature_telemetry.hand_openness.toFixed(2)}
                      </strong>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-950 rounded-lg p-2 text-center border border-slate-200 dark:border-slate-800">
                      <span className="text-slate-400 block text-[10px]">Pinch</span>
                      <strong className="text-slate-800 dark:text-slate-200">
                        {prediction.feature_telemetry.thumb_index_pinch.toFixed(2)}
                      </strong>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-950 rounded-lg p-2 text-center border border-slate-200 dark:border-slate-800">
                      <span className="text-slate-400 block text-[10px]">Thumb-Pinky</span>
                      <strong className="text-slate-800 dark:text-slate-200">
                        {prediction.feature_telemetry.thumb_pinky_span.toFixed(2)}
                      </strong>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Start the camera and show a hand sign to inspect live finger extension ratios, palm openness, and pinch span extracted from the 79-D vector.
                </p>
              )}
            </div>
          )}

          {/* Quick Guide Pill */}
          <div className="bg-teal-50/70 border border-teal-200/80 dark:bg-slate-900/60 dark:border-slate-800/80 rounded-xl p-4 text-xs text-slate-700 dark:text-slate-400 flex items-start space-x-3">
            <Sparkles className="w-4 h-4 text-teal-600 dark:text-cyan-400 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-900 dark:text-slate-300 block mb-0.5">ISL Practice Tip</strong>
              Hold your hand clearly within the camera frame with adequate lighting. The temporal smoothing filter stabilizes gestures to eliminate frame jitter.
            </div>
          </div>
        </div>
      </div>

      {/* Judge Quick-Try Supported Signs Strip */}
      <div className="mt-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="flex items-center space-x-2">
            <Eye className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Quick-Try Reference: 15 Supported ISL Signs
            </h3>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Click any sign to preview posture or add to test sentence
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {ISL_SIGN_CATALOG.map((item) => {
            const isActivePreview = previewSign?.signName === item.signName;
            return (
              <button
                key={item.signName}
                onClick={() => setPreviewSign(isActivePreview ? null : item)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all flex items-center space-x-1.5 ${
                  isActivePreview
                    ? 'bg-teal-500 text-slate-950 border-teal-500 font-semibold shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-teal-400'
                }`}
              >
                <span>{item.displayName}</span>
                <span className="opacity-70 text-[11px]">• {item.hindiText}</span>
              </button>
            );
          })}
        </div>

        {previewSign && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-36 h-28 flex-shrink-0">
              <HandVisual signName={previewSign.signName} className="w-full h-full" />
            </div>
            <div className="flex-1 text-xs space-y-1 text-center sm:text-left">
              <div className="text-base font-bold text-slate-900 dark:text-white">
                {previewSign.displayName} — <span className="text-teal-700 dark:text-teal-300">{previewSign.hindiText}</span>
              </div>
              <p className="text-slate-600 dark:text-slate-400">
                <strong>Posture:</strong> {previewSign.shortHint}
              </p>
              <div className="pt-1">
                <button
                  onClick={() => handleAddWord(previewSign.displayName)}
                  className="inline-flex items-center space-x-1 text-[11px] font-semibold bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30 px-2.5 py-1 rounded-lg"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add "{previewSign.displayName}" to Sentence Builder</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sentence Builder & Text-To-Speech Section */}
      <div className="mt-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs dark:shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
              <span>Sentence Builder & Text-to-Speech</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Assemble sequential sign words into natural English or Hindi sentences and synthesize spoken audio.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSmartPhraseMode((prev) => !prev)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                smartPhraseMode
                  ? 'bg-teal-50 text-teal-800 border-teal-300 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/40'
                  : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
              }`}
              title="Toggle between raw word chips and natural English/Hindi sentence phrasing"
            >
              {smartPhraseMode ? 'Smart Phrase: ON' : 'Raw Tokens'}
            </button>

            <button
              onClick={() => speak(sentenceText, outputLang)}
              disabled={!sentenceText.trim() || isSpeaking}
              className="flex items-center space-x-2 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-slate-950 font-semibold px-4 py-2 rounded-xl text-xs transition-all disabled:opacity-40 shadow-xs"
            >
              <Volume2 className="w-4 h-4" />
              <span>{isSpeaking ? 'Speaking...' : `Speak (${outputLang === 'hi' ? 'हिन्दी' : 'EN'})`}</span>
            </button>

            {isSpeaking && (
              <button
                onClick={stop}
                className="bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30 p-2 rounded-xl text-xs"
                title="Stop audio"
              >
                <VolumeX className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={handleCopySentence}
              disabled={!sentenceText.trim()}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:border-slate-700 p-2 rounded-xl transition-all disabled:opacity-40"
              title="Copy Sentence"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setSentenceWords([])}
              disabled={sentenceWords.length === 0}
              className="bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-rose-600 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-400 dark:hover:text-rose-400 p-2 rounded-xl transition-all disabled:opacity-40"
              title="Clear Sentence"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Word Chips Row */}
        <div className="min-h-[52px] bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center gap-2 mb-4">
          {sentenceWords.length === 0 ? (
            <span className="text-xs text-slate-400 italic">
              No words added yet. Use "Add Word to Sentence", enable Auto-Add, or click a sign in the Quick-Try strip above.
            </span>
          ) : (
            sentenceWords.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                className="inline-flex items-center space-x-1.5 bg-teal-50 border border-teal-200 text-teal-800 dark:bg-teal-500/15 dark:border-teal-500/30 dark:text-teal-200 px-3 py-1 rounded-lg text-xs font-medium shadow-2xs"
              >
                <span>{outputLang === 'hi' ? getLocalizedSignText(word, 'hi') : word}</span>
                <button
                  onClick={() => handleRemoveWord(idx)}
                  className="text-teal-600 hover:text-rose-600 dark:text-teal-400 dark:hover:text-rose-400 transition-colors font-bold"
                >
                  &times;
                </button>
              </span>
            ))
          )}
        </div>

        {/* Sentence Text Area (Editable) */}
        <div>
          <textarea
            value={sentenceText}
            onChange={(e) => setSentenceText(e.target.value)}
            placeholder="Combined English or Hindi sentence text will appear here. You can also edit freely..."
            rows={2}
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-teal-500 transition-colors resize-none shadow-xs"
          />
        </div>

        {/* Speech Voice Customization */}
        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center space-x-2">
            <span>Voice:</span>
            <select
              value={selectedVoice?.name || ''}
              onChange={(e) => {
                const v = voices.find((voice) => voice.name === e.target.value);
                if (v) setSelectedVoice(v);
              }}
              className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-800 dark:text-slate-200 text-xs focus:outline-none max-w-xs"
            >
              {voices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span>
                Speed: <strong>{rate}x</strong>
              </span>
              <input
                type="range"
                min="0.6"
                max="1.4"
                step="0.05"
                value={rate}
                onChange={(e) => setRate(parseFloat(e.target.value))}
                className="w-20 accent-teal-600 dark:accent-teal-400"
              />
            </div>
            <div className="flex items-center space-x-2">
              <span>
                Pitch: <strong>{pitch}</strong>
              </span>
              <input
                type="range"
                min="0.8"
                max="1.2"
                step="0.05"
                value={pitch}
                onChange={(e) => setPitch(parseFloat(e.target.value))}
                className="w-20 accent-teal-600 dark:accent-teal-400"
              />
            </div>
          </div>
        </div>

        {/* Linguistic Note */}
        <div className="mt-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-lg p-3 text-[11px] text-slate-600 dark:text-slate-400">
          <strong className="text-slate-800 dark:text-slate-200">Linguistic Context Note:</strong> Indian Sign Language (ISL) has its own rich grammatical structure (Subject-Object-Verb order, facial expressions, and spatial syntax). SignBridge AI combines recognized vocabulary tokens into natural English and Hindi phrases for accessible communication.
        </div>
      </div>

      {/* Bidirectional Hearing -> Deaf Visual ISL Reply */}
      <BidirectionalBridge />
    </div>
  );
};
