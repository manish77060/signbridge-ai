import React from 'react';
import { Award, Users, BookOpen } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 py-8 mt-16 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-6">
          {/* Project Details */}
          <div>
            <div className="flex items-center space-x-2 text-slate-900 dark:text-slate-200 font-semibold mb-2">
              <Award className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              <span>SignBridge AI</span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Real-Time Indian Sign Language (ISL) Recognition and Translation System developed for 
              <strong className="text-slate-900 dark:text-white"> AI Impact Expo 2026</strong>.
            </p>
            <p className="text-xs text-teal-600 dark:text-teal-400 mt-2 font-medium">
              Department of Artificial Intelligence & Machine Learning, Galgotias University
            </p>
          </div>

          {/* Team Members */}
          <div>
            <div className="flex items-center space-x-2 text-slate-900 dark:text-slate-200 font-semibold mb-2">
              <Users className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
              <span>Project Team (4 Members)</span>
            </div>
            <ul className="text-sm space-y-1 text-slate-700 dark:text-slate-300">
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                <span>Manmohan Singh</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                <span>Manish Yadav</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                <span>Priyanshu Pandey</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                <span>Shweta Priya</span>
              </li>
            </ul>
          </div>

          {/* Academic & ISL Note */}
          <div>
            <div className="flex items-center space-x-2 text-slate-900 dark:text-slate-200 font-semibold mb-2">
              <BookOpen className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              <span>Methodology & Standards</span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Gestures are benchmarked against <strong className="text-slate-900 dark:text-white">ISLRTC</strong> standards. Features leverage 79-D scale-invariant 
              geometric coordinates processed by an ensemble Random Forest classifier running real-time inference.
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 flex flex-col sm:flex-row justify-between items-center gap-2">
          <span>© 2026 SignBridge AI. Galgotias University • All Rights Reserved.</span>
          <span className="text-teal-700 dark:text-slate-400 font-medium">Competing for 1st Prize • AI Impact Expo 2026</span>
        </div>
      </div>
    </footer>
  );
};
