import React, { useRef, useState, useEffect, useCallback } from 'react';
import { 
  Camera, CameraOff, Volume2, VolumeX, Plus, Trash2, 
  Copy, Check, AlertCircle, RefreshCw, Sparkles, Sliders, ChevronDown
} from 'lucide-react';
import { api } from '../services/api';
import { PredictionResult, Landmark } from '../types';
import { useSpeech } from '../hooks/useSpeech';
import { getMediaPipe } from '../services/mediapipeLoader';
import { HandVisual } from '../components/HandVisual';
import { playRecognitionSound, getSpokenTextForSign } from '../services/sound';

export const LiveTranslator: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Camera & MediaPipe State
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isModelInferencing, setIsModelInferencing] = useState<boolean>(false);
  const [fps, setFps] = useState<number>(0);

  // Prediction State
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.45);
  const [handDetected, setHandDetected] = useState<boolean>(false);
  
  // Voice & Audio Output State
  const [autoSpeakSign, setAutoSpeakSign] = useState<boolean>(true);
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState<boolean>(true);

  // Sentence Builder State
  const [sentenceWords, setSentenceWords] = useState<string[]>([]);
  const [sentenceText, setSentenceText] = useState<string>('');
  const [autoAddEnabled, setAutoAddEnabled] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  
  // High-performance state tracking refs (prevents render stalls)
  const confidenceThresholdRef = useRef<number>(confidenceThreshold);
  const autoAddRef = useRef<boolean>(autoAddEnabled);
  const autoSpeakSignRef = useRef<boolean>(autoSpeakSign);
  const soundEffectsRef = useRef<boolean>(soundEffectsEnabled);
  const isInferencingRef = useRef<boolean>(false);
  const lastSignRef = useRef<string | null>(null);
  const lastAutoAddedSignRef = useRef<string | null>(null);
  const stableStartTimeRef = useRef<number>(0);

  // Sign Voice Announce Tracking Refs
  const lastSpokenSignRef = useRef<string | null>(null);
  const lastSpokenTimeRef = useRef<number>(0);
  const signHoldStartTimeRef = useRef<number>(0);
  const currentCandidateSignRef = useRef<string | null>(null);

  // Sync state to refs
  useEffect(() => {
    confidenceThresholdRef.current = confidenceThreshold;
  }, [confidenceThreshold]);

  useEffect(() => {
    autoAddRef.current = autoAddEnabled;
  }, [autoAddEnabled]);

  useEffect(() => {
    autoSpeakSignRef.current = autoSpeakSign;
  }, [autoSpeakSign]);

  useEffect(() => {
    soundEffectsRef.current = soundEffectsEnabled;
  }, [soundEffectsEnabled]);

  // Speech Hook
  const { 
    speak, stop, isSpeaking, voices, selectedVoice, setSelectedVoice, 
    rate, setRate, pitch, setPitch, isSupported: speechSupported 
  } = useSpeech();

  // Internal tracking refs
  const mpHandsRef = useRef<any>(null);
  const mpCameraRef = useRef<any>(null);
  const lastInferenceTimeRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const lastFpsUpdateRef = useRef<number>(Date.now());

  // Keep sentence text synchronized with word chips
  useEffect(() => {
    setSentenceText(sentenceWords.join(' '));
  }, [sentenceWords]);

  // Handle MediaPipe Landmark Results (Lightweight, 60 FPS non-blocking render loop)
  const onResults = useCallback((results: any) => {
    // Calculate FPS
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

      // Decoupled asynchronous server prediction (doesn't stall canvas framerate)
      if (now - lastInferenceTimeRef.current >= 40 && !isInferencingRef.current) {
        lastInferenceTimeRef.current = now;
        isInferencingRef.current = true;

        const lms: Landmark[] = landmarks.map((lm: any) => ({
          x: lm.x,
          y: lm.y,
          z: lm.z,
          visibility: lm.visibility
        }));

        api.predict(lms, confidenceThresholdRef.current)
          .then(res => {
            setPrediction(res);

            // 1. Auto-Voice Announce: Speak recognized sign out loud (e.g. "Stop", "Namaste", "Water", etc.)
            if (res.is_valid && res.display_name && res.display_name !== 'Sign not recognized' && res.display_name !== 'Awaiting Gesture...') {
              const spokenWord = getSpokenTextForSign(res.display_name);

              if (res.display_name === currentCandidateSignRef.current) {
                const holdDuration = Date.now() - signHoldStartTimeRef.current;
                const isNewSign = spokenWord !== lastSpokenSignRef.current;
                const cooldownElapsed = Date.now() - lastSpokenTimeRef.current >= 2800;

                // When user holds gesture stably for >= 400ms and it's either new or cooled down
                if (holdDuration >= 400 && (isNewSign || cooldownElapsed)) {
                  if (soundEffectsRef.current) {
                    playRecognitionSound('beep');
                  }
                  if (autoSpeakSignRef.current) {
                    speak(spokenWord);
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

            // 2. Auto-add logic: trigger if sign is stable for > 1.0 seconds
            if (autoAddRef.current && res.is_valid && res.display_name !== 'Sign not recognized') {
              if (res.display_name === lastSignRef.current) {
                if (Date.now() - stableStartTimeRef.current >= 1000 && lastAutoAddedSignRef.current !== res.display_name) {
                  setSentenceWords(prev => [...prev, res.display_name]);
                  lastAutoAddedSignRef.current = res.display_name;
                  stableStartTimeRef.current = Date.now();
                }
              } else {
                lastSignRef.current = res.display_name;
                stableStartTimeRef.current = Date.now();
              }
            } else {
              stableStartTimeRef.current = Date.now();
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
      lastSpokenSignRef.current = null; // Reset so presenting the gesture again immediately speaks
      stableStartTimeRef.current = Date.now();
    }
  }, []);

  // Canvas drawing routine for landmarks & bones
  const drawHandSkeleton = (ctx: CanvasRenderingContext2D, landmarks: any[], width: number, height: number) => {
    const CONNECTIONS = [
      [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
      [0, 5], [5, 6], [6, 7], [7, 8],       // Index
      [0, 9], [9, 10], [10, 11], [11, 12],   // Middle
      [0, 13], [13, 14], [14, 15], [15, 16], // Ring
      [0, 17], [17, 18], [18, 19], [19, 20], // Pinky
      [5, 9], [9, 13], [13, 17]             // Palm base
    ];

    // Draw lines (fast path without expensive canvas blur)
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#2dd4bf';

    for (const [startIdx, endIdx] of CONNECTIONS) {
      const p1 = landmarks[startIdx];
      const p2 = landmarks[endIdx];
      ctx.beginPath();
      ctx.moveTo(p1.x * width, p1.y * height);
      ctx.lineTo(p2.x * width, p2.y * height);
      ctx.stroke();
    }

    // Draw landmark joints (fast crisp circles)
    for (let i = 0; i < landmarks.length; i++) {
      const p = landmarks[i];
      const x = p.x * width;
      const y = p.y * height;

      ctx.beginPath();
      const isTip = [4, 8, 12, 16, 20].includes(i);
      ctx.arc(x, y, isTip ? 5 : 3.5, 0, 2 * Math.PI);
      ctx.fillStyle = isTip ? '#38bdf8' : '#ffffff';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();
    }
  };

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
          modelComplexity: 0, // Lite model for smooth 60 FPS real-time tracking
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
      stream.getTracks().forEach(t => t.stop());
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
    setSentenceWords(prev => [...prev, word]);
    // Also record to backend history
    api.addHistory({
      sign_name: prediction?.sign || word,
      display_name: word,
      confidence: prediction?.confidence || 0.9,
      was_valid: true,
      sentence_context: sentenceWords.concat(word).join(' ')
    }).catch(() => {});
  };

  // Remove word from sentence
  const handleRemoveWord = (index: number) => {
    setSentenceWords(prev => prev.filter((_, i) => i !== index));
  };

  // Copy sentence
  const handleCopySentence = () => {
    if (!sentenceText) return;
    navigator.clipboard.writeText(sentenceText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">15 ISL Classes Supported</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
              Live Sign Translator
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-1 max-w-2xl">
              Real-time Indian Sign Language gesture recognition via client-side MediaPipe landmark extraction 
              and server-side 79-D invariant feature classification.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center space-x-3">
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
            
            {/* Live Video Feed */}
            <video
              ref={videoRef}
              className={`w-full h-full object-cover transform -scale-x-100 ${!isCameraActive ? 'hidden' : ''}`}
              playsInline
              muted
            />

            {/* Landmark Skeleton Canvas Overlay */}
            <canvas
              ref={canvasRef}
              className={`absolute inset-0 w-full h-full object-cover transform -scale-x-100 pointer-events-none ${!isCameraActive ? 'hidden' : ''}`}
            />

            {/* Offline / Placeholder Screen */}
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

            {/* Camera Error Alert */}
            {cameraError && (
              <div className="absolute inset-x-4 top-4 bg-rose-950/90 border border-rose-500/50 rounded-xl p-4 text-rose-200 text-xs flex items-center space-x-3 backdrop-blur-md">
                <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
                <div>
                  <strong className="block font-medium">Camera Access Failed</strong>
                  <span>{cameraError}</span>
                </div>
              </div>
            )}

            {/* Real-time HUD Badges on Video */}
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
                  <div className={`px-2.5 py-1 rounded-lg text-xs font-medium border backdrop-blur-md flex items-center space-x-1.5 ${
                    handDetected 
                      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/30' 
                      : 'bg-slate-950/80 text-slate-400 border-slate-700'
                  }`}>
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
              <span>Confidence Threshold: <strong>{(confidenceThreshold * 100).toFixed(0)}%</strong></span>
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
              {/* Auto-Speak Sign (Voice) Toggle */}
              <label className="flex items-center space-x-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoSpeakSign}
                  onChange={(e) => setAutoSpeakSign(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-teal-600 focus:ring-teal-500 bg-white dark:bg-slate-800"
                />
                <Volume2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>Auto-Speak Sign</span>
              </label>

              {/* Sound Chime Toggle */}
              <label className="flex items-center space-x-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={soundEffectsEnabled}
                  onChange={(e) => setSoundEffectsEnabled(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-teal-600 focus:ring-teal-500 bg-white dark:bg-slate-800"
                />
                <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>Chime Tone</span>
              </label>

              {/* Auto-Add to Sentence Toggle */}
              <label className="flex items-center space-x-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoAddEnabled}
                  onChange={(e) => setAutoAddEnabled(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-teal-600 focus:ring-teal-500 bg-white dark:bg-slate-800"
                />
                <span>Auto-Add to Sentence</span>
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: AI Gesture Recognition HUD (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Main Recognition Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs dark:shadow-xl relative overflow-hidden">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
              <span className="uppercase tracking-wider font-semibold">Predicted ISL Sign</span>
              <div className="flex items-center space-x-2">
                {isSpeaking && (
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-teal-50 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-500/30 animate-pulse">
                    <Volume2 className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                    <span>Speaking</span>
                  </span>
                )}
                {prediction?.latency_ms ? (
                  <span className="font-mono text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-500/10 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-500/20">
                    {prediction.latency_ms.toFixed(1)} ms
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
                <p className={`text-xs mt-1.5 font-medium ${
                  prediction?.is_valid ? 'text-teal-600 dark:text-teal-400 font-semibold' : 'text-slate-500 dark:text-slate-400'
                }`}>
                  {prediction?.status || 'Start camera and present an ISL hand sign'}
                </p>
              </div>

              {/* Hand Visual Avatar */}
              {prediction?.sign && prediction.sign !== 'NO_HAND' && prediction.sign !== 'UNKNOWN' && prediction.sign !== 'ERROR' && (
                <div className="w-16 h-16 rounded-xl bg-slate-50 dark:bg-slate-950 border border-teal-500/40 overflow-hidden p-1 flex-shrink-0 shadow-sm flex items-center justify-center">
                  <HandVisual
                    signName={prediction.sign}
                    className="w-full h-full"
                    showEmoji={false}
                  />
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
                onClick={() => speak(prediction!.display_name)}
                title="Speak Word"
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:border-slate-700 p-2.5 rounded-xl transition-all disabled:opacity-40"
              >
                <Volume2 className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              </button>
            </div>
          </div>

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

      {/* Sentence Builder & Text-To-Speech Section */}
      {/* Sentence Builder & Text-To-Speech Section */}
      <div className="mt-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs dark:shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
              <span>Sentence Builder & Text-to-Speech</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Assemble sequential sign words into complete sentences and synthesize clear spoken audio.
            </p>
          </div>

          {/* Speech Controls Bar */}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => speak(sentenceText)}
              disabled={!sentenceText.trim() || isSpeaking}
              className="flex items-center space-x-2 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-slate-950 font-semibold px-4 py-2 rounded-xl text-xs transition-all disabled:opacity-40 shadow-xs"
            >
              <Volume2 className="w-4 h-4" />
              <span>{isSpeaking ? 'Speaking...' : 'Speak Sentence'}</span>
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
              No words added yet. Use "Add Word to Sentence" or enable Auto-Add while signing.
            </span>
          ) : (
            sentenceWords.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                className="inline-flex items-center space-x-1.5 bg-teal-50 border border-teal-200 text-teal-800 dark:bg-teal-500/15 dark:border-teal-500/30 dark:text-teal-200 px-3 py-1 rounded-lg text-xs font-medium shadow-2xs"
              >
                <span>{word}</span>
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
            placeholder="Combined sentence text will appear here. You can also edit freely..."
            rows={2}
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-teal-500 transition-colors resize-none shadow-xs"
          />
        </div>

        {/* Speech Voice Customization Accordion */}
        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center space-x-2">
            <span>Voice:</span>
            <select
              value={selectedVoice?.name || ''}
              onChange={(e) => {
                const v = voices.find(voice => voice.name === e.target.value);
                if (v) setSelectedVoice(v);
              }}
              className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-800 dark:text-slate-200 text-xs focus:outline-none"
            >
              {voices.map(v => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span>Speed: <strong>{rate}x</strong></span>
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
              <span>Pitch: <strong>{pitch}</strong></span>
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
          <strong className="text-slate-800 dark:text-slate-200">Linguistic Context Note:</strong> Indian Sign Language (ISL) has its own rich grammatical structure (Subject-Object-Verb order, facial expressions, and spatial syntax). SignBridge AI v1.0 recognizes isolated standard vocabulary signs; sentence generation combines recognized tokens for accessible speech readout.
        </div>
      </div>
    </div>
  );
};
