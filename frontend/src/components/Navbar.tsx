import React from 'react';
import { Camera, BookOpen, BarChart3, Info, Sparkles, Activity } from 'lucide-react';

interface NavbarProps {
  activeTab: 'translate' | 'learn' | 'analytics' | 'about';
  setActiveTab: (tab: 'translate' | 'learn' | 'analytics' | 'about') => void;
  backendHealthy: boolean;
  modelAccuracy: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  backendHealthy,
  modelAccuracy
}) => {
  const navItems = [
    { id: 'translate', label: 'Live Translator', icon: Camera },
    { id: 'learn', label: 'Learn ISL', icon: BookOpen },
    { id: 'analytics', label: 'Analytics & Model', icon: BarChart3 },
    { id: 'about', label: 'About & Team', icon: Info },
  ] as const;

  return (
    <header className="sticky top-0 z-50 bg-slate-900/90 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Branding */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('translate')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-teal-500/20">
              <Sparkles className="w-6 h-6 text-slate-950 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-teal-400 via-cyan-300 to-white bg-clip-text text-transparent">
                  SignBridge AI
                </span>
                <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/20">
                  ISL v1.0
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                AI Impact Expo 2026 • Galgotias University
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex space-x-1 sm:space-x-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-2 px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-teal-400' : 'text-slate-400'}`} />
                  <span className="hidden md:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* System Status Pill */}
          <div className="hidden lg:flex items-center space-x-3 bg-slate-800/70 border border-slate-700/60 rounded-full px-3 py-1 text-xs">
            <div className="flex items-center space-x-1.5">
              <span className={`w-2 h-2 rounded-full ${backendHealthy ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              <span className={backendHealthy ? 'text-emerald-400 font-medium' : 'text-amber-400 font-medium'}>
                {backendHealthy ? 'AI Engine Ready' : 'Connecting Engine...'}
              </span>
            </div>
            <div className="w-px h-3 bg-slate-700" />
            <div className="flex items-center space-x-1 text-slate-400">
              <Activity className="w-3.5 h-3.5 text-teal-400" />
              <span>Test Acc: <strong className="text-teal-300 font-mono">{(modelAccuracy * 100).toFixed(1)}%</strong></span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
