import React from 'react';
import { Camera, BookOpen, BarChart3, Info, Sparkles, Activity, Sun, Moon, Mic } from 'lucide-react';

interface NavbarProps {
  activeTab: 'jan-awaaz' | 'translate' | 'learn' | 'analytics' | 'about';
  setActiveTab: (tab: 'jan-awaaz' | 'translate' | 'learn' | 'analytics' | 'about') => void;
  backendHealthy: boolean;
  modelAccuracy: number;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  backendHealthy,
  modelAccuracy,
  theme,
  toggleTheme,
}) => {
  const navItems = [
    { id: 'jan-awaaz', label: 'Jan-Awaaz (Voice R2)', icon: Mic, badge: 'Round 2' },
    { id: 'translate', label: 'Live Translator', icon: Camera },
    { id: 'learn', label: 'Learn ISL', icon: BookOpen },
    { id: 'analytics', label: 'Analytics & Model', icon: BarChart3 },
    { id: 'about', label: 'About & Team', icon: Info },
  ] as const;

  return (
    <header className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-xs transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Branding */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('translate')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-500 to-cyan-400 flex items-center justify-center shadow-md shadow-teal-500/20">
              <Sparkles className="w-6 h-6 text-slate-950 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-teal-600 via-cyan-600 to-slate-900 dark:from-teal-400 dark:via-cyan-300 dark:to-white bg-clip-text text-transparent">
                  SignBridge AI
                </span>
                <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-400 border border-teal-500/20">
                  ISL v1.0
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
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
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? item.id === 'jan-awaaz'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40'
                        : 'bg-teal-50 text-teal-700 border border-teal-200 shadow-xs dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? (item.id === 'jan-awaaz' ? 'text-emerald-600 dark:text-emerald-400' : 'text-teal-600 dark:text-teal-400') : 'text-slate-500 dark:text-slate-400'}`} />
                  <span className="hidden md:inline">{item.label}</span>
                  {'badge' in item && (
                    <span className="hidden lg:inline text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-amber-400/20 text-amber-700 dark:text-amber-300 border border-amber-400/30">
                      R2
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Status Pill & Theme Toggle */}
          <div className="flex items-center space-x-3">
            {/* System Status Pill */}
            <div className="hidden lg:flex items-center space-x-3 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/60 rounded-full px-3 py-1 text-xs">
              <div className="flex items-center space-x-1.5">
                <span className={`w-2 h-2 rounded-full ${backendHealthy ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                <span className={backendHealthy ? 'text-emerald-700 dark:text-emerald-400 font-medium' : 'text-amber-700 dark:text-amber-400 font-medium'}>
                  {backendHealthy ? 'AI Engine Ready' : 'Connecting Engine...'}
                </span>
              </div>
              <div className="w-px h-3 bg-slate-300 dark:bg-slate-700" />
              <div className="flex items-center space-x-1 text-slate-600 dark:text-slate-400">
                <Activity className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>Test Acc: <strong className="text-teal-700 dark:text-teal-300 font-mono">{(modelAccuracy * 100).toFixed(1)}%</strong></span>
              </div>
            </div>

            {/* Bright / Dark Mode Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors shadow-xs"
              title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Bright Mode'}
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4 text-slate-700" />
              ) : (
                <Sun className="w-4 h-4 text-amber-400" />
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
