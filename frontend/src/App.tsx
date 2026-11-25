import React, { useState, useEffect } from 'react';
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
  const [modelAccuracy, setModelAccuracy] = useState<number>(0.9754);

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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-teal-500 selection:text-white">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        backendHealthy={backendHealthy}
        modelAccuracy={modelAccuracy}
      />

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
