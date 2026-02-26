

import React from 'react';
import { motion, MotionValue } from 'framer-motion';
import { Hexagon, Code2, Terminal, Sun, Moon, DownloadCloud } from 'lucide-react';
import { ProjectState } from '../types';

interface HeaderProps {
  logoRotateX: MotionValue<number>;
  logoRotateY: MotionValue<number>;
  showTerminal: boolean;
  setShowTerminal: (show: boolean) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  hasSavedProject: boolean;
  projectStatus: ProjectState['status'];
  onLoadSave: () => void;
  logoUrl?: string;
}

export const Header: React.FC<HeaderProps> = ({
  logoRotateX,
  logoRotateY,
  showTerminal,
  setShowTerminal,
  theme,
  toggleTheme,
  hasSavedProject,
  projectStatus,
  onLoadSave,
  logoUrl
}) => {
  return (
    <header className="border-b border-slate-200 dark:border-white/5 bg-white/80 dark:bg-[#020617]/80 backdrop-blur-md sticky top-0 z-50 transition-colors duration-300 transform-style-3d">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <motion.div 
          style={{ rotateX: logoRotateX, rotateY: logoRotateY }}
          whileHover={{ scale: 1.02 }}
          className="flex items-center gap-4 select-none group cursor-default perspective-1000"
        >
           <div className="relative transform-style-3d">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-lg blur opacity-30 group-hover:opacity-70 transition duration-500 [transform:translateZ(-10px)]"></div>
              <div className="relative w-10 h-10 bg-white dark:bg-[#0B0F19] rounded-lg border border-slate-200 dark:border-slate-700/50 flex items-center justify-center ring-1 ring-black/5 dark:ring-white/10 group-hover:ring-cyan-500/50 transition-all [transform:translateZ(10px)] shadow-xl overflow-hidden">
                 <motion.div 
                   whileHover={{ rotate: logoUrl ? 0 : 180 }}
                   transition={{ duration: 0.5 }}
                   className={`relative ${logoUrl ? 'w-full h-full' : 'text-cyan-500 dark:text-cyan-400'}`}
                 >
                   {logoUrl ? (
                     <img src={logoUrl} alt="Project Logo" className="w-full h-full object-cover" />
                   ) : (
                     <>
                        <Hexagon size={28} strokeWidth={1.5} className="text-slate-200 dark:text-slate-700/50 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-90" />
                        <Code2 size={18} strokeWidth={2.5} className="relative z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                     </>
                   )}
                 </motion.div>
              </div>
           </div>
           <div className="flex flex-col justify-center h-full transform-style-3d [transform:translateZ(5px)]">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white leading-none mb-0.5">
                HRS <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 to-blue-600 dark:from-cyan-400 dark:to-blue-500 font-extrabold">CodeForge</span>
              </h1>
              <div className="flex items-center gap-2">
                 <span className="text-[9px] font-mono text-slate-500 tracking-[0.25em] uppercase">AI Engineering</span>
              </div>
           </div>
        </motion.div>

        <div className="flex items-center gap-4">
          {/* Terminal Toggle */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowTerminal(!showTerminal)}
            className={`p-2 rounded-full transition-colors ${showTerminal ? 'bg-slate-200 dark:bg-white/10 text-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'}`}
            title="Toggle Terminal"
          >
            <Terminal size={20} />
          </motion.button>

          {/* Theme Toggle */}
          <motion.button
            whileHover={{ scale: 1.1, rotate: 15 }}
            whileTap={{ scale: 0.9 }}
            onClick={toggleTheme}
            className="p-2 rounded-full text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </motion.button>

          {hasSavedProject && projectStatus === 'idle' && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onLoadSave}
              className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 rounded-full transition-all border border-slate-200 dark:border-white/10 shadow-sm hover:shadow-md"
            >
              <DownloadCloud size={14} />
              Load Save
            </motion.button>
          )}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 text-[10px] text-slate-500 dark:text-slate-400 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            SYSTEM ONLINE
          </div>
        </div>
      </div>
    </header>
  );
};