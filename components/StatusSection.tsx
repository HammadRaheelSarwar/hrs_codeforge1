
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AgentCard } from './AgentCard';
import { TerminalOutput } from './TerminalOutput';
import { ProjectState, LogEntry, AgentRole, ProjectConfig } from '../types';
import { AGENTS } from '../constants';

interface StatusSectionProps {
  showAgents: boolean;
  showTerminal: boolean;
  projectState: ProjectState;
  logs: LogEntry[];
  config: ProjectConfig;
  dispatchLogs: React.Dispatch<any>;
  setShowTerminal: (show: boolean) => void;
}

export const StatusSection: React.FC<StatusSectionProps> = ({
  showAgents,
  showTerminal,
  projectState,
  logs,
  config,
  dispatchLogs,
  setShowTerminal
}) => {
  return (
    <AnimatePresence>
      {(showAgents || showTerminal) && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className={`grid grid-cols-1 ${showAgents && showTerminal ? 'lg:grid-cols-3' : 'lg:grid-cols-1 max-w-4xl mx-auto w-full'} gap-8 perspective-1000 z-10 relative`}
        >
          {/* Agents Column */}
          {showAgents && (
              <div className={`${showTerminal ? 'lg:col-span-2' : ''} grid grid-cols-2 gap-4`}>
                {AGENTS.map((agent) => {
                let isCompleted = false;
                if (agent.id === AgentRole.ARCHITECT && projectState.progress > 20) isCompleted = true;
                if (agent.id === AgentRole.DESIGNER && projectState.progress > 40) isCompleted = true;
                if (agent.id === AgentRole.DEVELOPER && projectState.progress > 60) isCompleted = true;
                if (agent.id === AgentRole.DEBUGGER && projectState.progress > 80) isCompleted = true;
                if (agent.id === AgentRole.QA && projectState.progress >= 100) isCompleted = true;

                return (
                    <AgentCard
                    key={agent.id}
                    agent={agent}
                    isActive={projectState.currentAgent === agent.id}
                    isCompleted={isCompleted}
                    />
                );
                })}
              </div>
          )}

          {/* Terminal Column */}
          {showTerminal && (
             <div className={`${showAgents ? 'lg:col-span-1' : 'w-full'}`}>
                 <TerminalOutput 
                   logs={logs} 
                   theme={config.theme} 
                   onClear={() => dispatchLogs({ type: 'CLEAR' })}
                   onClose={() => setShowTerminal(false)}
                 />
             </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
