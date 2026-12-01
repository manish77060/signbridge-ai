import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { JanAwaazVoicePortal } from './pages/JanAwaazVoicePortal';
import { LiveTranslator } from './pages/LiveTranslator';
import { LearnISL } from './pages/LearnISL';
import { Analytics } from './pages/Analytics';
import { About } from './pages/About';
import { api } from './services/api';

export function App() {
  const [activeTab, setActiveTab] = useState<'jan-awaaz' | 'translate' | 'learn' | 'analytics' | 'about'>('jan-awaaz');
  const [backendHealthy, setBackendHealthy] = useState<boolean>(false);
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
    const checkStatus = async () => {
      try {
        const health = await api.checkHealth();
        setBackendHealthy(health.model_loaded);

        const info = await api.getModelInfo();
        if (info.test_accuracy) {
          setModelAccuracy(info.test_accuracy);
        }
      } catch (err) {
        setBackendHealthy(false);
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 10000);
    return () => clearInterval(interval);
  }, []);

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

      <main className="flex-1">
        {activeTab === 'jan-awaaz' && <JanAwaazVoicePortal />}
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
