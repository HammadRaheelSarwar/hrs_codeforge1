
import React from 'react';
import { motion } from 'framer-motion';
import { Agent, AgentRole } from '../types';
import { Bot, Code2, Bug, ClipboardCheck, BrainCircuit, Loader2, CheckCircle2, Palette } from 'lucide-react';

interface AgentCardProps {
  agent: Agent;
  isActive: boolean;
  isCompleted: boolean;
  statusMessage?: string;
}

export const getAgentIcon = (role: AgentRole, className: string = "w-6 h-6") => {
  switch (role) {
    case AgentRole.ARCHITECT: return <BrainCircuit className={className} />;
    case AgentRole.DESIGNER: return <Palette className={className} />;
    case AgentRole.DEVELOPER: return <Code2 className={className} />;
    case AgentRole.DEBUGGER: return <Bug className={className} />;
    case AgentRole.QA: return <ClipboardCheck className={className} />;
    default: return <Bot className={className} />;
  }
};

export const AgentCard: React.FC<AgentCardProps> = ({ agent, isActive, isCompleted }) => {
  
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9, rotateX: 10 }}
      animate={{ opacity: 1, scale: 1, rotateX: 0 }}
      whileHover={{ 
        scale: 1.02, 
        rotateX: 5,
        rotateY: 5,
        y: -5,
        boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
        transition: { type: "spring", stiffness: 300, damping: 20 }
      }}
      whileTap={{ scale: 0.98 }}
      className={`
        relative overflow-hidden rounded-xl border transition-colors duration-500 group
        flex flex-col items-center justify-center min-h-[160px] w-full
        ${isActive 
          ? 'bg-white dark:bg-slate-900/80 border-cyan-500/50 shadow-[0_10px_30px_-10px_rgba(6,182,212,0.3)] dark:shadow-[0_10px_30px_-10px_rgba(6,182,212,0.15)] z-10' 
          : 'bg-white/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800/60 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-white/80 dark:hover:bg-slate-900/60 hover:shadow-xl'
        }
        backdrop-blur-md transform-style-3d cursor-default perspective-1000
      `}
    >
      {/* Active Scanning Effect */}
      {isActive && (
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute inset-x-0 h-[2px] bg-cyan-400/50 blur-[2px] animate-scan shadow-[0_0_10px_#22d3ee]"></div>
          <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/5 to-transparent"></div>
        </div>
      )}

      {/* Status Dot */}
      <div className="absolute top-3 right-3 flex items-center gap-1.5 transform-style-3d [transform:translateZ(10px)]">
        {isActive && (
          <span className="flex items-center gap-1.5">
             <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
              </span>
              <span className="text-[10px] font-mono text-cyan-600 dark:text-cyan-400 font-bold tracking-wider">ACTIVE</span>
          </span>
        )}
        {isCompleted && !isActive && (
           <span className="text-emerald-500">
             <CheckCircle2 className="w-4 h-4" />
           </span>
        )}
      </div>

      <div className="z-10 flex flex-col items-center gap-3 p-4 transform-style-3d [transform:translateZ(20px)]">
        {/* Icon Circle */}
        <motion.div 
          whileHover={{ rotate: 15, scale: 1.1 }}
          className={`
            p-3 rounded-2xl transition-all duration-500 shadow-sm
            ${isActive 
              ? 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 shadow-inner shadow-cyan-500/20' 
              : isCompleted 
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' 
                : 'bg-slate-100 dark:bg-slate-800/50 text-slate-500 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-400'
            }
          `}
        >
          {isActive ? <Loader2 className="w-8 h-8 animate-spin" /> : getAgentIcon(agent.id)}
        </motion.div>

        <div className="text-center space-y-1">
          <h3 className={`font-semibold text-sm tracking-wide ${isActive ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'}`}>
            {agent.name}
          </h3>
          <p className="text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-600 font-medium">
            {agent.id}
          </p>
        </div>
      </div>
      
      {/* Progress Bar (Bottom) */}
      {isActive && (
        <div className="absolute bottom-0 left-0 w-full h-1 bg-slate-100 dark:bg-slate-800">
           <motion.div 
             className="h-full bg-cyan-500 shadow-[0_0_10px_#22d3ee]"
             initial={{ width: '0%' }}
             animate={{ width: '100%' }}
             transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
           />
        </div>
      )}
    </motion.div>
  );
};
