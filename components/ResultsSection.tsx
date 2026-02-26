

import React from 'react';
import { motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { ResultViewer } from './ResultViewer';
import { Artifacts, CodeVersion, ProjectConfig } from '../types';

interface ResultsSectionProps {
  artifacts: Artifacts;
  onRefine: (instructions: string) => void;
  onRevert: (version: CodeVersion) => void;
  isRefining: boolean;
  onReset: () => void;
  config: ProjectConfig;
}

export const ResultsSection: React.FC<ResultsSectionProps> = ({
  artifacts,
  onRefine,
  onRevert,
  isRefining,
  onReset,
  config
}) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 50, rotateX: 10 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ delay: 0.2, type: "spring", damping: 20 }}
      className="space-y-6 pb-20 origin-top z-10 relative"
    >
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/5 pb-4">
        <h3 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
          <motion.span 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, delay: 0.5 }}
            className="flex items-center justify-center w-8 h-8 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 dark:border-emerald-500/50"
          >
            <span className="text-sm">✓</span>
          </motion.span>
          Production Build Ready
        </h3>
        <motion.button 
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={onReset}
          className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 px-4 py-2 rounded-lg"
        >
          <RotateCcw size={14} /> Start New Project
        </motion.button>
      </div>
      
      <ResultViewer 
        artifacts={artifacts} 
        onRefine={onRefine}
        onRevert={onRevert}
        isRefining={isRefining}
        config={config}
      />
    </motion.div>
  );
};
