import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, BookOpen, CheckCircle, Sparkles, Camera, 
  ArrowRight, Award, HelpCircle, Filter, Volume2 
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { VocabularyItem, Landmark } from '../types';
import { useSpeech } from '../hooks/useSpeech';
import { getMediaPipe } from '../services/mediapipeLoader';
import { HandVisual } from '../components/HandVisual';
import { playRecognitionSound, getSpokenTextForSign } from '../services/sound';

export const LearnISL: React.FC = () => {
  const [vocabulary, setVocabulary] = useState<VocabularyItem[]>([]);
  const [filteredVocab, setFilteredVocab] = useState<VocabularyItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSign, setSelectedSign] = useState<VocabularyItem | null>(null);

  // Practice Mode State
  const [isPracticing, setIsPracticing] = useState<boolean>(false);
  const [practiceSuccess, setPracticeSuccess] = useState<boolean>(false);
  const [practiceConfidence, setPracticeConfidence] = useState<number>(0);
  const [practiceFeedback, setPracticeFeedback] = useState<string>('Present the sign to the camera');
  const [masteredSigns, setMasteredSigns] = useState<Set<string>>(new Set());

  // Practice Camera Refs
  const practiceVideoRef = useRef<HTMLVideoElement | null>(null);
  const practiceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mpHandsRef = useRef<any>(null);
  const mpCameraRef = useRef<any>(null);
  const successTimerRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  const { speak } = useSpeech();

  useEffect(() => {
    api.getVocabulary()
      .then(data => {
        setVocabulary(data);
        setFilteredVocab(data);
        if (data.length > 0) setSelectedSign(data[0]);
      })
      .catch(err => console.error('Failed to load vocabulary:', err));
  }, []);

  // Filter Logic
  useEffect(() => {
    let result = vocabulary;
    if (selectedCategory !== 'All') {
      result = result.filter(item => item.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(item => 
        item.display_name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.hand_shape.toLowerCase().includes(q)
      );
    }
    setFilteredVocab(result);
  }, [vocabulary, selectedCategory, searchQuery]);

  const categories = ['All', 'Greetings', 'Courtesy', 'Responses', 'Needs', 'Family', 'Expressions', 'Commands'];

  // Start Practice Mode with live camera
  const startPractice = (sign: VocabularyItem) => {
    setSelectedSign(sign);
    setIsPracticing(true);
    setPracticeSuccess(false);
    setPracticeConfidence(0);
    setPracticeFeedback(`Show '${sign.display_name}' gesture`);
    successTimerRef.current = 0;

    // Small delay to ensure DOM video element is mounted
    setTimeout(() => {
      initPracticeCamera(sign.sign_name);
    }, 100);
  };

  const stopPractice = () => {
    if (mpCameraRef.current) {
      mpCameraRef.current.stop();
      mpCameraRef.current = null;
    }
    if (practiceVideoRef.current && practiceVideoRef.current.srcObject) {
      const stream = practiceVideoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(t => t.stop());
      practiceVideoRef.current.srcObject = null;
    }
    setIsPracticing(false);
  };

  const initPracticeCamera = async (targetSignName: string) => {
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
        hands.onResults((results: any) => onPracticeResults(results, targetSignName));
        mpHandsRef.current = hands;
      }

      if (practiceVideoRef.current) {
        const camera = new CameraConstructor(practiceVideoRef.current, {
          onFrame: async () => {
            if (practiceVideoRef.current && mpHandsRef.current) {
              await mpHandsRef.current.send({ image: practiceVideoRef.current });
            }
          },
          width: 480,
          height: 360,
        });
        await camera.start();
        mpCameraRef.current = camera;
      }
    } catch (e) {
      console.error('Practice camera error:', e);
      setPracticeFeedback('Could not access camera. Please check permissions.');
    }
  };

  const onPracticeResults = async (results: any, targetSign: string) => {
    const canvas = practiceCanvasRef.current;
    const video = practiceVideoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth || 480;
      canvas.height = video.videoHeight || 360;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      const landmarks = results.multiHandLandmarks[0];

      // Draw simple skeleton
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#2dd4bf';
      for (const p of landmarks) {
        ctx.beginPath();
        ctx.arc(p.x * canvas.width, p.y * canvas.height, 3, 0, 2 * Math.PI);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
      }

      const now = Date.now();
      if (now - lastTimeRef.current >= 80) {
        lastTimeRef.current = now;
        const lms: Landmark[] = landmarks.map((lm: any) => ({ x: lm.x, y: lm.y, z: lm.z }));
        
        try {
          const res = await api.predict(lms, 0.55);
          
          if (res.sign === targetSign && res.confidence >= 0.70) {
            setPracticeConfidence(res.confidence);
            setPracticeFeedback(`Great! Holding '${res.display_name}'...`);
            successTimerRef.current += (now - lastTimeRef.current);

            if (successTimerRef.current >= 900 && !practiceSuccess) {
              setPracticeSuccess(true);
              setPracticeFeedback('Sign Mastered! Excellent form!');
              setMasteredSigns(prev => new Set([...prev, targetSign]));
              playRecognitionSound('success');
              speak(`${getSpokenTextForSign(selectedSign?.display_name || targetSign)}! Mastered!`);
              confetti({
                particleCount: 80,
                spread: 70,
                origin: { y: 0.6 }
              });
            }
          } else {
            successTimerRef.current = 0;
            setPracticeConfidence(res.confidence);
            if (res.is_valid) {
              setPracticeFeedback(`Detected '${res.display_name}'. Adjust posture for '${targetSign}'.`);
            } else {
              setPracticeFeedback('Refine hand orientation towards camera.');
            }
          }
        } catch (err) {
          console.error(err);
        }
      }
    } else {
      setPracticeFeedback('No hand detected. Position your hand in frame.');
      setPracticeConfidence(0);
      successTimerRef.current = 0;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200 dark:bg-cyan-500/20 dark:text-cyan-300 dark:border-cyan-500/30">
                Education & Training
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">ISLRTC Benchmark</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
              Learn Indian Sign Language
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-1 max-w-2xl">
              Explore standard ISL gestures with structured biomechanical instructions, 
              hand shapes, usage examples, and an interactive real-time camera practice mode.
            </p>
          </div>

          <div className="flex items-center space-x-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 shadow-xs">
            <Award className="w-5 h-5 text-amber-500" />
            <div className="text-xs">
              <span className="text-slate-500 dark:text-slate-400 block">Mastered Gestures</span>
              <strong className="text-slate-900 dark:text-white font-mono text-sm">{masteredSigns.size} / {vocabulary.length}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 mb-8 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        {/* Category Pills */}
        <div className="flex items-center space-x-1 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-teal-500 text-slate-950 font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search gestures..."
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-teal-500 shadow-2xs"
          />
        </div>
      </div>

      {/* Main Content Grid: Vocabulary Cards & Detail / Practice Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Sign Cards Grid (7 cols) */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredVocab.map((item) => {
            const isSelected = selectedSign?.id === item.id;
            const isMastered = masteredSigns.has(item.sign_name);

            return (
              <div
                key={item.id}
                onClick={() => setSelectedSign(item)}
                className={`cursor-pointer rounded-2xl p-5 border transition-all duration-200 relative ${
                  isSelected
                    ? 'bg-teal-50/50 dark:bg-slate-800/80 border-teal-500/50 shadow-md shadow-teal-500/10'
                    : 'bg-white dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs'
                }`}
              >
                {isMastered && (
                  <div className="absolute top-4 right-4 bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/20 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center space-x-1">
                    <CheckCircle className="w-3 h-3 text-amber-500" />
                    <span>Mastered</span>
                  </div>
                )}

                <div className="flex items-center space-x-2 text-xs text-teal-700 dark:text-teal-400 font-medium mb-1">
                  <span>{item.category}</span>
                  <span>•</span>
                  <span className="text-slate-500 dark:text-slate-400">{item.difficulty}</span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{item.display_name}</h3>
                
                {/* Visual Hand Gesture Illustration (Guaranteed 100% Inline Rendering) */}
                <div className="mb-3 group-hover:border-teal-500/50 transition-all">
                  <HandVisual signName={item.sign_name} className="w-full h-36" />
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mb-4 leading-relaxed">
                  {item.description}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px] truncate max-w-[150px]">
                    {item.hand_shape}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      startPractice(item);
                    }}
                    className="flex items-center space-x-1 text-teal-600 dark:text-teal-300 hover:text-teal-700 dark:hover:text-teal-200 font-semibold text-xs"
                  >
                    <span>Practice</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Selected Sign Details / Live Practice Mode (5 cols) */}
        <div className="lg:col-span-5">
          {selectedSign && (
            <div className="sticky top-24 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm dark:shadow-xl">
              
              {!isPracticing ? (
                /* Detail View */
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                      Gesture Specification
                    </span>
                    <button
                      onClick={() => speak(`${selectedSign.display_name}. ${selectedSign.description}`)}
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
                      title="Read Description"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>

                  <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-1">
                    {selectedSign.display_name}
                  </h2>
                  <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400 mb-4">
                    <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-700 dark:text-slate-300">{selectedSign.category}</span>
                    <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-700 dark:text-slate-300">{selectedSign.difficulty}</span>
                  </div>

                  {/* Large High-Res Hand Illustration (Guaranteed 100% Inline Rendering) */}
                  <HandVisual signName={selectedSign.sign_name} className="w-full h-44 mb-5" />

                  <div className="space-y-4 text-xs">
                    <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800/80">
                      <strong className="text-slate-900 dark:text-slate-200 block mb-1 text-sm font-semibold">
                        Hand Configuration
                      </strong>
                      <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{selectedSign.hand_shape}</p>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800/80">
                      <strong className="text-slate-900 dark:text-slate-200 block mb-1 text-sm font-semibold">
                        Kinematic Motion
                      </strong>
                      <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{selectedSign.movement}</p>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800/80">
                      <strong className="text-slate-900 dark:text-slate-200 block mb-1 text-sm font-semibold">
                        Example Context
                      </strong>
                      <p className="text-teal-700 dark:text-teal-300 italic">"{selectedSign.usage_example}"</p>
                    </div>
                  </div>

                  <div className="mt-6">
                    <button
                      onClick={() => startPractice(selectedSign)}
                      className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-slate-950 font-bold py-3 px-4 rounded-xl shadow-md shadow-teal-500/20 transition-all transform active:scale-95"
                    >
                      <Camera className="w-5 h-5" />
                      <span>Start Interactive Practice</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Interactive Practice Camera View */
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-teal-700 dark:text-teal-400 uppercase tracking-wider flex items-center space-x-1.5">
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <span>Practice Mode</span>
                    </span>
                    <button
                      onClick={stopPractice}
                      className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium"
                    >
                      Exit Practice
                    </button>
                  </div>

                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                    Target: {selectedSign.display_name}
                  </h3>

                  {/* Practice Video Feed */}
                  <div className="relative aspect-[4/3] bg-slate-950 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-800 mb-4 shadow-sm">
                    <video
                      ref={practiceVideoRef}
                      className="w-full h-full object-cover transform -scale-x-100"
                      playsInline
                      muted
                    />
                    <canvas
                      ref={practiceCanvasRef}
                      className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 pointer-events-none"
                    />

                    {practiceSuccess && (
                      <div className="absolute inset-0 bg-teal-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center">
                        <Award className="w-12 h-12 text-amber-400 mb-2 animate-bounce" />
                        <h4 className="text-lg font-bold text-white mb-1">Gesture Mastered!</h4>
                        <p className="text-xs text-teal-200">
                          You performed the {selectedSign.display_name} sign with excellent form.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Real-time Feedback & Accuracy Meter */}
                  <div className="space-y-3">
                    <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-center font-medium text-slate-800 dark:text-slate-300 shadow-2xs">
                      {practiceFeedback}
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Match Confidence</span>
                        <span className="font-mono text-teal-700 dark:text-teal-400 font-bold">
                          {(practiceConfidence * 100).toFixed(0)}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-teal-500 dark:bg-teal-400 h-full rounded-full transition-all duration-200"
                          style={{ width: `${practiceConfidence * 100}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex space-x-2 pt-2">
                      <button
                        onClick={() => {
                          setPracticeSuccess(false);
                          successTimerRef.current = 0;
                        }}
                        className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs py-2 rounded-lg font-medium transition-colors"
                      >
                        Try Again
                      </button>
                      <button
                        onClick={stopPractice}
                        className="flex-1 bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 dark:bg-teal-500/15 dark:border-teal-500/30 dark:text-teal-300 text-xs py-2 rounded-lg font-medium transition-colors"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}
        </div>
      </div>
    </div>
  );
};
