
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { LogEntry, AgentRole } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { Maximize2, Minimize2, X, Trash2, Search, Filter, XCircle, Info, Loader2, CheckCircle2, MoreHorizontal, ChevronDown, ListFilter, RefreshCw } from 'lucide-react';
import { getAgentIcon } from './AgentCard';

interface TerminalOutputProps {
  logs: LogEntry[];
  onClear?: () => void;
  onClose?: () => void;
  theme?: string;
}

type TabType = 'TERMINAL' | 'OUTPUT' | 'DEBUG_CONSOLE';

export const TerminalOutput: React.FC<TerminalOutputProps> = ({ logs, onClear, onClose, theme = 'Modern' }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  // UI State
  const [activeTab, setActiveTab] = useState<TabType>('TERMINAL');
  const [isMaximized, setIsMaximized] = useState(false);
  const [showToolbar, setShowToolbar] = useState(false);
  
  // Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAgent, setSelectedAgent] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  
  // CLI State
  const [cmdInput, setCmdInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [localSystemMessage, setLocalSystemMessage] = useState<string | null>(null);

  // Scroll State
  const [isAtBottom, setIsAtBottom] = useState(true);

  // --- Theme Logic ---
  const getThemeConfig = (t: string) => {
    switch (t) {
      case 'Dracula': 
        return { 
          bg: 'bg-[#282a36]', 
          headerBg: 'bg-[#21222c]', 
          borderColor: 'border-[#6272a4]', 
          accent: 'text-[#ff79c6]', 
          selection: 'selection:bg-[#44475a]',
          tabActive: 'border-[#ff79c6] text-[#f8f8f2]',
          tabInactive: 'text-[#6272a4]',
          inputBg: 'bg-[#44475a]'
        };
      case 'Solarized': 
        return { 
          bg: 'bg-[#002b36]', 
          headerBg: 'bg-[#073642]', 
          borderColor: 'border-[#586e75]', 
          accent: 'text-[#2aa198]', 
          selection: 'selection:bg-[#073642]',
          tabActive: 'border-[#2aa198] text-[#fdf6e3]',
          tabInactive: 'text-[#657b83]',
          inputBg: 'bg-[#073642]'
        };
      case 'Monokai': 
        return { 
          bg: 'bg-[#272822]', 
          headerBg: 'bg-[#1e1f1c]', 
          borderColor: 'border-[#75715e]', 
          accent: 'text-[#a6e22e]', 
          selection: 'selection:bg-[#49483e]',
          tabActive: 'border-[#a6e22e] text-[#f8f8f2]',
          tabInactive: 'text-[#75715e]',
          inputBg: 'bg-[#3e3d32]'
        };
      case 'Cyberpunk': 
        return { 
          bg: 'bg-[#050505]', 
          headerBg: 'bg-[#000000]', 
          borderColor: 'border-cyan-900', 
          accent: 'text-cyan-400', 
          selection: 'selection:bg-cyan-900/30',
          tabActive: 'border-cyan-500 text-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.3)]',
          tabInactive: 'text-cyan-900',
          inputBg: 'bg-[#1a1a1a]'
        };
      default: // VS Code Dark (Modern)
        return { 
          bg: 'bg-[#1e1e1e]', 
          headerBg: 'bg-[#252526]', 
          borderColor: 'border-[#2b2b2b]', 
          accent: 'text-[#007fd4]', 
          selection: 'selection:bg-[#264f78]',
          tabActive: 'border-[#e7e7e7] text-[#e7e7e7]',
          tabInactive: 'text-[#969696]',
          inputBg: 'bg-[#3c3c3c]'
        };
    }
  };

  const themeConfig = getThemeConfig(theme);

  // --- Filtering Logic ---
  const filteredLogs = useMemo(() => {
    let result = logs;

    // 1. Tab Filters
    if (activeTab === 'OUTPUT') {
      result = result.filter(l => l.type === 'info' || l.type === 'success');
    } else if (activeTab === 'DEBUG_CONSOLE') {
      result = result.filter(l => l.type === 'error' || l.type === 'thinking' || l.message.toLowerCase().includes('debug'));
    }

    // 2. Agent Filter
    if (selectedAgent !== 'ALL') {
      result = result.filter(l => l.agent === selectedAgent);
    }

    // 3. Type Filter
    if (selectedType !== 'ALL') {
      result = result.filter(l => l.type === selectedType.toLowerCase());
    }
    
    // 4. Search Filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(l => 
        l.message.toLowerCase().includes(q) || 
        l.agent.toLowerCase().includes(q)
      );
    }

    return result;
  }, [logs, activeTab, selectedAgent, searchQuery, selectedType]);

  // Keep filters visible if active
  useEffect(() => {
    if (searchQuery || selectedAgent !== 'ALL' || selectedType !== 'ALL') {
        setShowToolbar(true);
    }
  }, [searchQuery, selectedAgent, selectedType]);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedAgent('ALL');
    setSelectedType('ALL');
  };

  // --- Auto-Scroll Logic ---
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    const atBottom = scrollHeight - scrollTop - clientHeight < 50;
    setIsAtBottom(atBottom);
  };

  useEffect(() => {
    if (isAtBottom && scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [filteredLogs.length, isAtBottom, localSystemMessage]);

  // --- Handlers ---
  const handleCommand = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
        const cmd = cmdInput.trim();
        if (!cmd) return;

        setCmdHistory(prev => [...prev, cmd]);
        setHistoryIndex(-1);
        setCmdInput('');
        setLocalSystemMessage(null);

        const parts = cmd.split(' ');
        const command = parts[0].toLowerCase();
        const args = parts.slice(1);

        switch (command) {
            case 'clear':
            case 'cls':
                if (onClear) onClear();
                break;
            case 'exit':
            case 'quit':
                if (onClose) onClose();
                break;
            case 'help':
                setLocalSystemMessage("Available commands: clear, exit, filter [agent], search [text], max, min");
                break;
            case 'filter':
                if (args[0] && Object.values(AgentRole).includes(args[0].toUpperCase() as any)) {
                    setSelectedAgent(args[0].toUpperCase());
                    setLocalSystemMessage(`Filter set to: ${args[0].toUpperCase()}`);
                } else if (args[0] === 'clear' || args[0] === 'all') {
                    setSelectedAgent('ALL');
                    setSelectedType('ALL');
                    setLocalSystemMessage(`Filters cleared.`);
                } else {
                    setLocalSystemMessage(`Usage: filter [${Object.values(AgentRole).join('|')}|all]`);
                }
                break;
            case 'search':
                setSearchQuery(args.join(' '));
                setShowToolbar(true);
                break;
            case 'max':
                setIsMaximized(true);
                break;
            case 'min':
                setIsMaximized(false);
                break;
            default:
                setLocalSystemMessage(`Command not found: ${command}. Type 'help' for list.`);
        }
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (cmdHistory.length > 0) {
            const newIndex = historyIndex === -1 ? cmdHistory.length - 1 : Math.max(0, historyIndex - 1);
            setHistoryIndex(newIndex);
            setCmdInput(cmdHistory[newIndex]);
        }
    } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (historyIndex !== -1) {
            const newIndex = Math.min(cmdHistory.length - 1, historyIndex + 1);
            setHistoryIndex(newIndex);
            setCmdInput(cmdHistory[newIndex]);
        } else {
             setCmdInput('');
        }
    }
  };

  const focusInput = () => {
    // Prevent focusing if copying text
    if (window.getSelection()?.toString()) return;
    inputRef.current?.focus();
  };

  return (
    <motion.div 
        layout
        className={`
            ${themeConfig.bg} ${themeConfig.borderColor} ${themeConfig.selection}
            flex flex-col font-mono text-sm transition-all duration-300 overflow-hidden
            ${isMaximized ? 'fixed inset-4 z-50 md:inset-10 shadow-2xl' : 'w-full h-96 relative group shadow-xl'}
            border rounded-lg
        `}
        onClick={focusInput}
    >
      
      {/* VS Code Panel Header */}
      <div className={`h-9 flex items-center justify-between select-none shrink-0 z-20 ${themeConfig.headerBg} border-b ${themeConfig.borderColor}`}>
        <div className="flex h-full overflow-x-auto no-scrollbar px-2 gap-1">
            {(['TERMINAL', 'OUTPUT', 'DEBUG_CONSOLE'] as TabType[]).map((tab) => (
                <button 
                    key={tab}
                    onClick={(e) => { e.stopPropagation(); setActiveTab(tab); }}
                    className={`
                        relative flex items-center gap-2 px-3 h-full text-[11px] uppercase tracking-wide min-w-max transition-colors font-semibold
                        ${activeTab === tab ? themeConfig.tabActive : themeConfig.tabInactive}
                        hover:text-white
                    `}
                >
                    {tab.replace('_', ' ')}
                    {activeTab === tab && (
                        <motion.div 
                            layoutId="activeTabBorder"
                            className={`absolute bottom-0 left-0 right-0 h-[1px] ${activeTab === tab ? 'bg-current' : 'bg-transparent'}`}
                        />
                    )}
                </button>
            ))}
        </div>
        
        <div className="flex items-center gap-1 pr-2 text-[#969696]">
             <button 
                onClick={(e) => { e.stopPropagation(); setShowToolbar(!showToolbar); }}
                className={`p-1 rounded hover:bg-[#3c3c3c] hover:text-white transition-colors ${showToolbar ? 'text-white bg-[#3c3c3c]' : ''}`}
                title="Toggle Filter Toolbar"
            >
                <ListFilter size={14} />
            </button>
             <button 
                onClick={(e) => { e.stopPropagation(); onClear?.(); }} 
                className="p-1 hover:bg-[#3c3c3c] hover:text-white rounded transition-colors" 
                title="Clear Terminal"
             >
                <Trash2 size={14} />
             </button>
             <button 
                onClick={(e) => { e.stopPropagation(); setIsMaximized(!isMaximized); }} 
                className="p-1 hover:bg-[#3c3c3c] hover:text-white rounded transition-colors"
                title={isMaximized ? "Minimize" : "Maximize"}
             >
                 {isMaximized ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
             </button>
             <button 
                onClick={(e) => { e.stopPropagation(); onClose?.(); }} 
                className="p-1 hover:bg-[#c93838] hover:text-white rounded transition-colors" 
                title="Close Panel"
             >
                 <X size={14} />
             </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <AnimatePresence>
        {showToolbar && (
            <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className={`border-b ${themeConfig.borderColor} ${themeConfig.headerBg} overflow-hidden shrink-0`}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="p-2 flex flex-wrap gap-2 items-center">
                    {/* Search Field */}
                    <div className="relative flex-1 min-w-[150px] max-w-xs">
                        <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-[#969696]" />
                        <input 
                            type="text" 
                            value={searchQuery} 
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Filter logs..." 
                            className={`w-full ${themeConfig.inputBg} border border-transparent focus:border-[#007fd4] rounded-sm text-[12px] text-[#cccccc] pl-7 pr-2 py-1 outline-none placeholder:text-[#808080]`}
                        />
                    </div>

                    {/* Agent Filter */}
                    <div className={`flex items-center gap-1 ${themeConfig.inputBg} px-2 py-1 rounded-sm border border-transparent focus-within:border-[#007fd4]`}>
                        <Filter size={12} className="text-[#969696]" />
                        <select 
                            value={selectedAgent}
                            onChange={(e) => setSelectedAgent(e.target.value)}
                            className="bg-transparent text-[12px] text-[#cccccc] outline-none cursor-pointer border-none appearance-none pr-4"
                            style={{ backgroundImage: 'none' }}
                        >
                            <option value="ALL">All Agents</option>
                            {Object.values(AgentRole).map(role => (
                                <option key={role} value={role}>{role}</option>
                            ))}
                        </select>
                        <ChevronDown size={10} className="text-[#969696] -ml-2" />
                    </div>

                    {/* Type Filter */}
                    <div className={`flex items-center gap-1 ${themeConfig.inputBg} px-2 py-1 rounded-sm border border-transparent focus-within:border-[#007fd4]`}>
                        <Info size={12} className="text-[#969696]" />
                        <select 
                            value={selectedType}
                            onChange={(e) => setSelectedType(e.target.value)}
                            className="bg-transparent text-[12px] text-[#cccccc] outline-none cursor-pointer border-none appearance-none pr-4"
                            style={{ backgroundImage: 'none' }}
                        >
                            <option value="ALL">All Types</option>
                            <option value="INFO">Info</option>
                            <option value="SUCCESS">Success</option>
                            <option value="ERROR">Error</option>
                            <option value="THINKING">Thinking</option>
                        </select>
                         <ChevronDown size={10} className="text-[#969696] -ml-2" />
                    </div>

                    {/* Clear Filters Button */}
                    {(searchQuery || selectedAgent !== 'ALL' || selectedType !== 'ALL') && (
                        <button 
                            onClick={clearFilters}
                            className="flex items-center gap-1 px-2 py-1 hover:bg-[#c93838] hover:text-white text-[#969696] text-[11px] rounded transition-colors"
                        >
                            <XCircle size={12} /> Clear
                        </button>
                    )}

                    {/* Count Badge */}
                    <div className="ml-auto text-[10px] text-[#808080] font-mono">
                         Showing {filteredLogs.length} / {logs.length}
                    </div>
                </div>
            </motion.div>
        )}
      </AnimatePresence>
      
      {/* Terminal Body */}
      <div 
        ref={scrollRef}
        onScroll={handleScroll}
        className={`flex-1 overflow-y-auto p-3 space-y-0.5 font-mono text-[13px] leading-relaxed scroll-smooth custom-scrollbar ${themeConfig.bg}`}
      >
        <div className="text-[#6b6b6b] mb-4 select-none text-[12px] flex flex-col gap-0.5">
           <p>HRS CodeForge Terminal [Version 2.5.0]</p>
           <p>(c) HRS CodeForge Corporation. All rights reserved.</p>
           <p className="mt-2">Type 'help' for available commands.</p>
        </div>

        <AnimatePresence initial={false}>
        {filteredLogs.map((log) => (
          <motion.div 
            key={log.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex gap-3 group/line hover:bg-white/5 -mx-3 px-3 py-0.5 rounded-sm items-start"
          >
            {/* Timestamp */}
            <span className="text-[#569cd6] shrink-0 opacity-40 select-none text-[11px] w-[68px] font-mono pt-[1px]">
              {new Date(log.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' })}
            </span>

            {/* Agent Icon & Name */}
            <div className={`flex items-center gap-2 shrink-0 w-32 ${
                  log.agent === 'ARCHITECT' ? 'text-[#c586c0]' : 
                  log.agent === 'DEVELOPER' ? 'text-[#4fc1ff]' : 
                  log.agent === 'DEBUGGER' ? 'text-[#dcdcaa]' : 
                  log.agent === 'DESIGNER' ? 'text-[#ce9178]' : 
                  'text-[#4ec9b0]' 
                }`}>
               <span className="opacity-80 scale-90">{getAgentIcon(log.agent, "w-3.5 h-3.5")}</span>
               <span className="font-semibold text-[11px] tracking-tight truncate">
                  {log.agent}
               </span>
            </div>

            {/* Separator */}
            <span className="text-[#404040] select-none font-light">│</span>

            {/* Message with Status Icon */}
            <div className="flex-1 break-words flex items-start gap-2 min-w-0">
                <span className="mt-[3px] shrink-0 opacity-80">
                  {log.type === 'thinking' ? <Loader2 size={12} className="animate-spin text-[#6a9955]" /> : 
                   log.type === 'success' ? <CheckCircle2 size={12} className="text-[#b5cea8]" /> : 
                   log.type === 'error' ? <XCircle size={12} className="text-[#f44747]" /> :
                   <Info size={12} className="text-[#3794ff]" />
                  }
                </span>
                <span className={`font-medium ${
                  log.type === 'error' ? 'text-[#f44747]' : 
                  log.type === 'success' ? 'text-[#b5cea8]' : 
                  log.type === 'thinking' ? 'text-[#6a9955]' : 
                  'text-[#cccccc]'
                }`}>
                  {log.message}
                </span>
                
                {log.type === 'thinking' && (
                     <motion.span 
                        animate={{ opacity: [0, 1, 0] }} 
                        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                        className="ml-1 inline-block text-[#6a9955]"
                     >
                       <span className="inline-block w-2 h-4 bg-[#6a9955] align-middle animate-pulse ml-1" />
                     </motion.span>
                )}
            </div>
          </motion.div>
        ))}
        </AnimatePresence>

        {localSystemMessage && (
             <motion.div 
               initial={{ opacity: 0, y: 5 }}
               animate={{ opacity: 1, y: 0 }}
               className="flex gap-2 mt-2 text-[#4fc1ff] italic text-[12px] ml-[115px]"
             >
                 <Info size={12} className="mt-0.5" /> {localSystemMessage}
             </motion.div>
        )}
        
        {/* Active Command Line */}
        <div className="flex items-center gap-2 mt-4 pt-2 border-t border-white/5 -mx-3 px-3">
             <div className="flex items-center gap-0 opacity-100 select-none text-[13px] whitespace-nowrap font-bold">
                <span className="text-[#73c991]">➜</span>
                <span className="ml-2 text-[#63bceb]">~/hrs-codeforge</span>
                <span className="ml-2 text-[#6c6c6c]">git:(</span>
                <span className="text-[#e06c75]">main</span>
                <span className="text-[#6c6c6c]">)</span>
                <span className="ml-2 text-[#e5c07b]">✗</span>
             </div>
             
             <div className="flex-1 relative flex items-center">
                 <input 
                    ref={inputRef}
                    type="text"
                    value={cmdInput}
                    onChange={(e) => setCmdInput(e.target.value)}
                    onKeyDown={handleCommand}
                    className="w-full bg-transparent border-none outline-none text-[#e0e0e0] font-mono text-[13px] placeholder:text-white/10 caret-white"
                    spellCheck="false"
                    autoComplete="off"
                 />
             </div>
        </div>

      </div>
    </motion.div>
  );
};
