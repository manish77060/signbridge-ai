import React from 'react';
import {
  Award, Users, Building2, Layers,
  Code2, Globe2, AlertCircle
} from 'lucide-react';

export const About: React.FC = () => {
  const teamMembers = [
    {
      name: "Manmohan Singh",
      role: "AI/ML Engineer & Computer Vision",
      focus: "MediaPipe landmark processing, model architecture, and feature engineering",
      avatarBg: "from-teal-500 to-emerald-500"
    },
    {
      name: "Manish Yadav",
      role: "Full-Stack Developer & Architect",
      focus: "FastAPI REST API, SQLite persistence, React architecture and system integration",
      avatarBg: "from-cyan-500 to-blue-500"
    },
    {
      name: "Priyanshu Pandey",
      role: "Dataset & ML Evaluation Specialist",
      focus: "ISL gesture dataset creation, cross-signer validation, and metric evaluation",
      avatarBg: "from-purple-500 to-indigo-500"
    },
    {
      name: "Shweta Priya",
      role: "UI/UX & Accessibility Specialist",
      focus: "Design system, Web Speech API integration, and educational practice UX",
      avatarBg: "from-pink-500 to-rose-500"
    }
  ];

  const techStack = [
    { category: "Frontend", items: ["React 18", "TypeScript", "Tailwind CSS", "Lucide Icons", "Vite"] },
    { category: "Backend", items: ["Python 3.14", "FastAPI", "Uvicorn", "Pydantic v2", "SQLAlchemy"] },
    { category: "Computer Vision", items: ["MediaPipe Hands (WASM)", "21 3D Landmarks", "60 FPS Canvas Overlay"] },
    { category: "Machine Learning & XAI", items: ["Scikit-learn", "Random Forest (150 trees)", "79-D Invariant Features", "Live Feature Telemetry"] },
    { category: "Speech & Persistence", items: ["Web Speech API (EN / हिन्दी)", "Two-Way Text-to-ISL", "PostgreSQL 18 / SQLite3"] },
  ];

  const sdgGoals = [
    {
      code: "SDG 4",
      title: "Quality Education",
      detail: "Interactive 'Learn ISL' practice mode with real-time accuracy & mastery feedback for inclusive classrooms.",
      badge: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30"
    },
    {
      code: "SDG 8",
      title: "Decent Work & Inclusion",
      detail: "Zero-hardware-cost browser translator empowering Deaf & Hard-of-Hearing citizens in offices, hospitals & banks.",
      badge: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30"
    },
    {
      code: "SDG 9",
      title: "Innovation & Infrastructure",
      detail: "Sub-15ms edge-assisted AI architecture pairing client WebAssembly landmarks with lightweight ensemble inference.",
      badge: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30"
    },
    {
      code: "SDG 17",
      title: "Partnerships & Access",
      detail: "Bidirectional English & Hindi communication bridging ISLRTC standards with public service accessibility.",
      badge: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30"
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero Banner */}
      <div className="bg-gradient-to-br from-teal-50/80 via-white to-cyan-50/80 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/40 border border-teal-100 dark:border-slate-800 rounded-3xl p-8 sm:p-12 shadow-xs dark:shadow-2xl relative overflow-hidden mb-12">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center space-x-2 bg-teal-50 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-500/20 text-teal-800 dark:text-teal-300 px-3 py-1 rounded-full text-xs font-semibold mb-4">
            <Award className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <span>AI Impact Expo 2026 • Galgotias University</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
            SignBridge AI
          </h1>
          <p className="text-xl text-teal-700 dark:text-teal-300 font-semibold mt-2">
            Bidirectional Indian Sign Language (ISL) Recognition & Translation System
          </p>

          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base mt-4 leading-relaxed">
            SignBridge AI bridges the communication gap between the Deaf and Hard-of-Hearing community and hearing individuals in both directions. 
            By uniting client-side computer vision with explainable server-side machine learning, the system provides real-time ISL gesture translation, 
            bilingual English &amp; Hindi speech synthesis, and visual ISL reply playback with mathematical rigor and zero fake predictions.
          </p>
        </div>
      </div>

      {/* Team Section */}
      <div className="mb-12">
        <div className="flex items-center space-x-2 text-xs font-semibold text-teal-700 dark:text-teal-400 uppercase tracking-wider mb-2">
          <Users className="w-4 h-4" />
          <span>Project Team</span>
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight mb-2">
          Developed by 4-Member Student Team
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
          School of Artificial Intelligence, Department of AI &amp; Machine Learning, Galgotias University
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {teamMembers.map((member) => (
            <div 
              key={member.name}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs dark:shadow-lg hover:border-slate-300 dark:hover:border-slate-700 transition-all"
            >
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-tr ${member.avatarBg} flex items-center justify-center text-slate-950 font-bold text-lg mb-4 shadow-sm`}>
                {member.name.split(' ').map(n => n[0]).join('')}
              </div>

              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-0.5">{member.name}</h3>
              <p className="text-xs text-teal-700 dark:text-teal-400 font-medium mb-3">{member.role}</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{member.focus}</p>
            </div>
          ))}
        </div>
      </div>

      {/* University & Expo Context */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center space-x-3 mb-3">
            <div className="p-2 rounded-xl bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Galgotias University</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">School of Artificial Intelligence</p>
            </div>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Galgotias University fosters technological innovation with societal impact. This project was conceptualized 
            under the guidance of faculty to solve accessibility challenges in India using edge computing and AI.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center space-x-3 mb-3">
            <div className="p-2 rounded-xl bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">AI Impact Expo 2026</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Innovation, Evaluation &amp; Excellence</p>
            </div>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Presented as an accessible, explainable AI system competing at AI Impact Expo 2026. Built with a genuine, testable 
            machine learning pipeline, multi-signer held-out evaluation, and zero fabricated predictions.
          </p>
        </div>
      </div>

      {/* UN SDG Social Impact Alignment */}
      <div className="mb-12">
        <div className="flex items-center space-x-2 text-xs font-semibold text-teal-700 dark:text-teal-400 uppercase tracking-wider mb-2">
          <Globe2 className="w-4 h-4" />
          <span>Societal Impact &amp; UN SDGs</span>
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight mb-5">
          Aligned with Sustainable Development Goals
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {sdgGoals.map((goal) => (
            <div key={goal.code} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
              <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border mb-3 ${goal.badge}`}>
                {goal.code}
              </span>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1.5">{goal.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{goal.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Architecture & Pipeline */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 mb-12 shadow-xs dark:shadow-xl">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4 flex items-center space-x-2">
          <Layers className="w-5 h-5 text-teal-600 dark:text-teal-400" />
          <span>End-to-End System Architecture</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-xs">
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="text-teal-700 dark:text-teal-400 font-mono font-bold text-sm mb-1">01. Acquisition</div>
            <strong className="text-slate-900 dark:text-slate-200 block mb-1">Webcam Feed</strong>
            <p className="text-slate-600 dark:text-slate-400">30–60 FPS camera frame capture via HTML5 MediaStream.</p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="text-teal-700 dark:text-teal-400 font-mono font-bold text-sm mb-1">02. Vision</div>
            <strong className="text-slate-900 dark:text-slate-200 block mb-1">MediaPipe Hands</strong>
            <p className="text-slate-600 dark:text-slate-400">21 3D hand topological landmarks localized in real-time.</p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="text-teal-700 dark:text-teal-400 font-mono font-bold text-sm mb-1">03. Features</div>
            <strong className="text-slate-900 dark:text-slate-200 block mb-1">79-D Normalizer</strong>
            <p className="text-slate-600 dark:text-slate-400">Wrist translation, mirror invariance, palm scale &amp; extension ratios.</p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="text-teal-700 dark:text-teal-400 font-mono font-bold text-sm mb-1">04. Inference</div>
            <strong className="text-slate-900 dark:text-slate-200 block mb-1">Ensemble RF + XAI</strong>
            <p className="text-slate-600 dark:text-slate-400">150 decision trees evaluate probabilities with live geometric telemetry.</p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="text-teal-700 dark:text-teal-400 font-mono font-bold text-sm mb-1">05. Bridge</div>
            <strong className="text-slate-900 dark:text-slate-200 block mb-1">Two-Way Output</strong>
            <p className="text-slate-600 dark:text-slate-400">Bilingual EN/Hindi TTS + Speech/Text to animated ISL reply sequences.</p>
          </div>
        </div>
      </div>

      {/* Technology Stack Grid */}
      <div className="mb-12">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4 flex items-center space-x-2">
          <Code2 className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
          <span>Technology Stack</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          {techStack.map(cat => (
            <div key={cat.category} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
              <strong className="text-teal-700 dark:text-teal-400 block font-semibold mb-2">{cat.category}</strong>
              <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
                {cat.items.map(it => (
                  <li key={it} className="flex items-center space-x-1.5">
                    <span className="w-1 h-1 rounded-full bg-slate-400 dark:bg-slate-500" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Limitations & Future Roadmap */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3 flex items-center space-x-2">
          <AlertCircle className="w-5 h-5 text-amber-500" />
          <span>Current Limitations & Research Roadmap</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-700 dark:text-slate-300">
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <strong className="text-slate-900 dark:text-white block mb-1">Isolated Vocabulary vs Continuous Grammar</strong>
            <p className="text-slate-600 dark:text-slate-400">
              Version 1.0 translates 15 isolated key signs. Full ISL grammatical sentence parsing requires recurrent temporal modeling (e.g. Transformers / Bi-LSTM on continuous video).
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <strong className="text-slate-900 dark:text-white block mb-1">Two-Handed Signs & Facial Markers</strong>
            <p className="text-slate-600 dark:text-slate-400">
              Several ISL signs utilize both hands or facial expressions (mouth morphemes, eyebrow raises) as grammatical markers. Roadmap v2.0 will incorporate MediaPipe Holistic.
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <strong className="text-slate-900 dark:text-white block mb-1">Environmental Lighting Sensitivity</strong>
            <p className="text-slate-600 dark:text-slate-400">
              Extreme backlighting or motion blur can reduce landmark tracking confidence. In such scenarios, the system safely reports "Sign not recognized" rather than guessing.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
