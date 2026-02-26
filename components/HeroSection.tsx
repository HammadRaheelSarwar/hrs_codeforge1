

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Settings, Mic, MicOff, Zap, Play, Palette, HelpCircle, Package, Upload, Image, X } from 'lucide-react';
import { ProjectConfig, ProjectState } from '../types';
import { AVAILABLE_THEMES, THEME_DESCRIPTIONS, AVAILABLE_LIBRARIES, LIBRARY_DESCRIPTIONS } from '../constants';

interface HeroSectionProps {
  inputPrompt: string;
  setInputPrompt: (val: string | ((prev: string) => string)) => void;
  isListening: boolean;
  projectStatus: ProjectState['status'];
  onStart: () => void;
  onVoiceInput: () => void;
  config: ProjectConfig;
  setConfig: React.Dispatch<React.SetStateAction<ProjectConfig>>;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  inputPrompt,
  setInputPrompt,
  isListening,
  projectStatus,
  onStart,
  onVoiceInput,
  config,
  setConfig,
}) => {
  const [showConfig, setShowConfig] = useState(false);
  const configPanelRef = useRef<HTMLDivElement>(null);
  const configButtonRef = useRef<HTMLButtonElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Click outside to close config panel
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        showConfig &&
        configPanelRef.current &&
        !configPanelRef.current.contains(event.target as Node) &&
        (!configButtonRef.current || !configButtonRef.current.contains(event.target as Node))
      ) {
        setShowConfig(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showConfig]);

  const toggleLibrary = (lib: string) => {
    setConfig(prev => ({
      ...prev,
      libraries: prev.libraries.includes(lib) 
        ? prev.libraries.filter(l => l !== lib)
        : [...prev.libraries, lib]
    }));
  };

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setConfig(prev => ({ ...prev, logoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const removeLogo = () => {
    setConfig(prev => ({ ...prev, logoUrl: undefined }));
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  return (
    <section className="flex flex-col items-center justify-center max-w-4xl mx-auto w-full text-center mt-8 relative z-20">
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="mb-12 w-full"
      >
        <motion.div 
           whileHover={{ scale: 1.05, y: -2 }}
           className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-semibold tracking-wide mb-6 shadow-sm cursor-default"
        >
           <Sparkles size={12} /> POWERED BY GEMINI 3 PRO
        </motion.div>
        <h2 className="text-5xl md:text-7xl font-bold mb-8 leading-tight tracking-tight text-slate-900 dark:text-white">
          Build Software <br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 dark:from-cyan-400 dark:via-blue-500 dark:to-purple-500 animate-shine bg-[length:200%_auto]">
            At The Speed of Thought
          </span>
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-lg md:text-xl mb-10 max-w-2xl mx-auto leading-relaxed">
          Describe your idea. Our autonomous multi-agent team will architect, design, code, debug, and deploy it instantly.
        </p>

        <div className="relative w-full max-w-2xl mx-auto group">
          <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-purple-600 rounded-full opacity-20 group-hover:opacity-40 blur transition duration-500"></div>
          <motion.div 
            className="relative flex items-center transform-style-3d"
            whileHover={{ scale: 1.01 }}
          >
             {/* Config Toggle Button */}
             <div className="absolute left-2 z-20">
                <motion.button 
                    ref={configButtonRef}
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setShowConfig(!showConfig)}
                    className={`p-2.5 rounded-full transition-all ${showConfig ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/10'}`}
                    title="Configure Project Settings"
                >
                    <Settings size={20} />
                </motion.button>
             </div>

             <input
                type="text"
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && projectStatus !== 'working' && onStart()}
                disabled={projectStatus === 'working'}
                placeholder={isListening ? "Listening..." : "Describe your dream app..."}
                className="w-full bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 rounded-full py-5 pl-16 pr-48 text-slate-900 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-slate-400 dark:focus:border-slate-600 focus:ring-0 transition-all shadow-2xl text-lg"
              />
              
              <div className="absolute right-2 top-2 bottom-2 flex items-center gap-2">
                 <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={onVoiceInput}
                    className={`h-full aspect-square rounded-full flex items-center justify-center transition-all ${
                      isListening 
                      ? 'bg-red-500/20 text-red-500 animate-pulse border border-red-500/50' 
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                    title={isListening ? "Stop recording" : "Speak to type"}
                  >
                    {isListening ? <MicOff size={20} /> : <Mic size={20} />}
                  </motion.button>

                 <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onStart}
                    disabled={!inputPrompt || projectStatus === 'working'}
                    className="h-full bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 rounded-full px-8 font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 hover:shadow-lg dark:hover:shadow-[0_0_20px_rgba(255,255,255,0.3)] shadow-md group-hover:shadow-[0_0_25px_rgba(59,130,246,0.5)]"
                  >
                    {projectStatus === 'working' ? (
                      <Zap className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span className="hidden sm:inline">Generate</span>
                        <Play className="w-4 h-4 fill-current" />
                      </>
                    )}
                  </motion.button>
              </div>
          </motion.div>
          
          {/* Configuration Panel */}
          <AnimatePresence>
             {showConfig && (
                <motion.div
                    ref={configPanelRef}
                    initial={{ opacity: 0, rotateX: -20, y: -20 }}
                    animate={{ opacity: 1, rotateX: 0, y: 0 }}
                    exit={{ opacity: 0, rotateX: -20, y: -20 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    className="absolute top-full left-0 right-0 mt-4 bg-white dark:bg-[#0F1117] border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-2xl z-30 ring-1 ring-black/5 dark:ring-white/10 origin-top perspective-1000 text-left"
                >
                    {/* Branding Section */}
                    <div className="mb-8 border-b border-slate-200 dark:border-slate-800 pb-6">
                        <div className="mb-4">
                            <h4 className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                <Image size={14} className="text-pink-500 dark:text-pink-400" /> Project Identity
                            </h4>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 flex items-start gap-1">
                                <HelpCircle size={10} className="mt-0.5" /> Upload a logo to personalize the header.
                            </p>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="relative w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden group/upload">
                                {config.logoUrl ? (
                                    <>
                                        <img src={config.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                                        <button 
                                            onClick={removeLogo}
                                            className="absolute inset-0 bg-black/60 opacity-0 group-hover/upload:opacity-100 flex items-center justify-center text-white transition-opacity"
                                        >
                                            <X size={16} />
                                        </button>
                                    </>
                                ) : (
                                    <Image size={20} className="text-slate-400" />
                                )}
                            </div>
                            <div>
                                <input 
                                    type="file" 
                                    ref={fileInputRef}
                                    onChange={handleLogoUpload}
                                    accept="image/*"
                                    className="hidden" 
                                />
                                <button 
                                    onClick={() => fileInputRef.current?.click()}
                                    className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
                                >
                                    <Upload size={12} /> Upload Logo
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Theme Selection */}
                        <div>
                            <div className="mb-4">
                              <h4 className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                  <Palette size={14} className="text-cyan-500 dark:text-cyan-400" /> UI Theme
                              </h4>
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 flex items-start gap-1">
                                <HelpCircle size={10} className="mt-0.5" /> Controls colors, typography, and spacing.
                              </p>
                            </div>
                            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto custom-scrollbar pr-2">
                                {AVAILABLE_THEMES.map(theme => (
                                    <motion.button
                                        key={theme}
                                        whileHover={{ scale: 1.02, z: 10 }}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={() => setConfig(prev => ({...prev, theme}))}
                                        title={THEME_DESCRIPTIONS[theme]}
                                        className={`relative px-3 py-2 text-xs font-medium rounded-lg transition-all z-0 flex items-center justify-center transform-style-3d ${
                                            config.theme === theme 
                                            ? 'text-cyan-600 dark:text-cyan-400' 
                                            : 'text-slate-600 dark:text-slate-500 hover:text-slate-900 dark:hover:text-slate-300'
                                        }`}
                                    >
                                        {config.theme === theme && (
                                            <motion.div
                                                layoutId="activeTheme"
                                                className="absolute inset-0 bg-cyan-500/10 dark:bg-cyan-500/20 border border-cyan-500/50 rounded-lg -z-10 shadow-[0_0_15px_rgba(6,182,212,0.3)]"
                                                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                                            />
                                        )}
                                        <span className="relative z-10">{theme}</span>
                                    </motion.button>
                                ))}
                            </div>
                        </div>
                        
                        {/* Library Selection */}
                        <div>
                            <div className="mb-4">
                              <h4 className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                  <Package size={14} className="text-purple-500 dark:text-purple-400" /> Libraries
                              </h4>
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 flex items-start gap-1">
                                <HelpCircle size={10} className="mt-0.5" /> Pre-configured packages to speed up development.
                              </p>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                {AVAILABLE_LIBRARIES.map(lib => (
                                    <motion.button
                                        key={lib}
                                        whileHover={{ scale: 1.02, z: 10 }}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={() => toggleLibrary(lib)}
                                        title={LIBRARY_DESCRIPTIONS[lib]}
                                        className={`relative px-3 py-2 text-xs font-medium rounded-lg border transition-all text-left flex items-center justify-between group overflow-hidden transform-style-3d ${
                                            config.libraries.includes(lib) 
                                            ? 'border-purple-500/50 text-purple-600 dark:text-purple-400' 
                                            : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-500 hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-900 dark:hover:text-slate-300'
                                        }`}
                                    >
                                        {config.libraries.includes(lib) && (
                                             <motion.div
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                className="absolute inset-0 bg-purple-500/10 dark:bg-purple-500/20"
                                            />
                                        )}
                                        <span className="relative z-10">{lib}</span>
                                        <div className={`relative z-10 w-2 h-2 rounded-full transition-colors duration-300 ${config.libraries.includes(lib) ? 'bg-purple-500 dark:bg-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.6)]' : 'bg-slate-300 dark:bg-slate-700 group-hover:bg-slate-400 dark:group-hover:bg-slate-600'}`}></div>
                                    </motion.button>
                                ))}
                            </div>
                        </div>
                    </div>
                </motion.div>
             )}
          </AnimatePresence>
        </div>
        
        <div className="mt-8 flex gap-3 justify-center flex-wrap opacity-70">
          {['SaaS Dashboard', '3D Portfolio', 'E-commerce Store', 'Task Manager'].map(ex => (
            <motion.button 
              key={ex}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setInputPrompt(ex)}
              disabled={projectStatus === 'working'}
              className="px-4 py-2 bg-white/50 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 border border-slate-200 dark:border-white/5 rounded-full text-xs font-medium text-slate-600 dark:text-slate-400 transition-all shadow-sm"
            >
              {ex}
            </motion.button>
          ))}
        </div>
      </motion.div>
    </section>
  );
};