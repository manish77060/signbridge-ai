import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LiveTranslator } from './pages/LiveTranslator';
import { LearnISL } from './pages/LearnISL';
import { Analytics } from './pages/Analytics';
import { About } from './pages/About';
import { api } from './services/api';

export function App() {
  const [activeTab, setActiveTab] = useState<'translate' | 'learn' | 'analytics' | 'about'>('translate');
  const [backendHealthy, setBackendHealthy] = useState<boolean>(false);
  const [backendChecking, setBackendChecking] = useState<boolean>(true);
  const [modelAccuracy, setModelAccuracy] = useState<number>(0.9754);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('signbridge_theme');
    return (saved === 'dark' || saved === 'light') ? saved : 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('signbridge_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  useEffect(() => {
    let active = true;

    const checkStatus = async () => {
      try {
        const health = await api.checkHealth();
        if (!active) return;
        setBackendHealthy(health.model_loaded);
        setBackendChecking(false);

        const info = await api.getModelInfo();
        if (active && info.test_accuracy) {
          setModelAccuracy(info.test_accuracy);
        }
      } catch (err) {
        if (!active) return;
        setBackendHealthy(false);
        setBackendChecking(false);
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, backendHealthy ? 240000 : 8000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [backendHealthy]);

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'} flex flex-col font-sans selection:bg-teal-500 selection:text-white transition-colors duration-200`}>
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        backendHealthy={backendHealthy}
        modelAccuracy={modelAccuracy}
        theme={theme}
        toggleTheme={toggleTheme}
      />

      {!backendHealthy && !backendChecking && (
        <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 text-xs py-2 px-4 text-center">
          Waking AI inference engine on Render... First load after inactivity takes ~30 seconds, then predictions run in ~12 ms.
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'translate' && <LiveTranslator />}
        {activeTab === 'learn' && <LearnISL />}
        {activeTab === 'analytics' && <Analytics />}
        {activeTab === 'about' && <About />}
      </main>

      <Footer />
    </div>
  );
}

export default App;
