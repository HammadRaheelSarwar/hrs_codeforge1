

import React, { useState, useReducer, useRef, useEffect } from 'react';
import { AgentRole, ProjectState, LogEntry, Artifacts, CodeVersion, ProjectConfig, Consultation } from './types';
import { runArchitectAgent, runDeveloperAgent, runDebuggerAgent, runQAAgent, runRefineAgent, runDesignerAgent, runDeveloperReview, runArchitectConsultation } from './services/ai';
import { motion, useMotionValue, useTransform, useSpring } from 'framer-motion';

// Components
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { StatusSection } from './components/StatusSection';
import { ResultsSection } from './components/ResultsSection';
import { Footer } from './components/Footer';

// --- Reducer for Logs ---
type LogAction = { type: 'ADD'; entry: Omit<LogEntry, 'id' | 'timestamp'> } | { type: 'CLEAR' };

const logReducer = (state: LogEntry[], action: LogAction): LogEntry[] => {
  if (action.type === 'CLEAR') return [];
  return [
    ...state,
    {
      ...action.entry,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
    },
  ];
};

function App() {
  const [projectState, setProjectState] = useState<ProjectState>({
    status: 'idle',
    currentAgent: null,
    progress: 0,
    prompt: '',
  });
  
  const [logs, dispatchLogs] = useReducer(logReducer, []);
  const [artifacts, setArtifacts] = useState<Artifacts>({});
  const [isRefining, setIsRefining] = useState(false);
  const [hasSavedProject, setHasSavedProject] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showTerminal, setShowTerminal] = useState(false);
  
  // Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
        return localStorage.getItem('theme') as 'light' | 'dark' || 'dark';
    }
    return 'dark';
  });

  // Project Config State with Auto-Save
  const [config, setConfig] = useState<ProjectConfig>(() => {
    if (typeof window !== 'undefined') {
      const savedConfig = localStorage.getItem('hrs_codeforge_config');
      if (savedConfig) {
        try {
          return JSON.parse(savedConfig);
        } catch (e) {
          console.error("Failed to parse saved config", e);
        }
      }
    }
    return {
      theme: 'Modern',
      libraries: [],
      logoUrl: undefined
    };
  });

  // Auto-save config changes
  useEffect(() => {
    try {
      localStorage.setItem('hrs_codeforge_config', JSON.stringify(config));
    } catch (e) {
      console.error("Failed to save config to localStorage (quota exceeded?)", e);
    }
  }, [config]);
  
  const [inputPrompt, setInputPrompt] = useState('');
  const recognitionRef = useRef<any>(null);
  
  // Parallax Motion Values
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Smooth spring physics for parallax
  const springConfig = { damping: 25, stiffness: 150 };
  const springX = useSpring(mouseX, springConfig);
  const springY = useSpring(mouseY, springConfig);

  // Background movement (subtle, opposite direction)
  const bgX = useTransform(springX, [-0.5, 0.5], ['10px', '-10px']);
  const bgY = useTransform(springY, [-0.5, 0.5], ['10px', '-10px']);

  // Header/Logo movement (slight tilt effect)
  const logoRotateX = useTransform(springY, [-0.5, 0.5], [5, -5]);
  const logoRotateY = useTransform(springX, [-0.5, 0.5], [-5, 5]);

  // Apply theme to document
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    // Check for saved project
    const saved = localStorage.getItem('hrs_codeforge_project');
    if (saved) {
      setHasSavedProject(true);
    }

    const handleMouseMove = (e: MouseEvent) => {
      // Normalize mouse position from -0.5 to 0.5
      const { innerWidth, innerHeight } = window;
      mouseX.set((e.clientX / innerWidth) - 0.5);
      mouseY.set((e.clientY / innerHeight) - 0.5);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const loadSavedProject = () => {
    try {
      const saved = localStorage.getItem('hrs_codeforge_project');
      if (saved) {
        const data = JSON.parse(saved);
        if (data) {
          if (data.artifacts) {
            setArtifacts(data.artifacts);
          }
          if (data.config) {
            setConfig(data.config);
          }
          
          setProjectState({
            status: 'completed',
            currentAgent: null,
            progress: 100,
            prompt: 'Restored from Save'
          });
          dispatchLogs({ type: 'CLEAR' });
          dispatchLogs({ type: 'ADD', entry: { agent: AgentRole.ARCHITECT, message: 'Project restored from local storage.', type: 'success' } });
          setShowTerminal(true);
        }
      }
    } catch (e) {
      console.error("Failed to load project", e);
    }
  };

  const addLog = (agent: AgentRole, message: string, type: LogEntry['type'] = 'info') => {
    dispatchLogs({ type: 'ADD', entry: { agent, message, type } });
  };

  const handleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      alert("Voice input is not supported in this browser.");
      return;
    }
    
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;
    
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    
    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
      
      if (event.error === 'network') {
         alert("Voice input failed due to a network error. Please check your internet connection.");
      } else if (event.error === 'not-allowed') {
         alert("Microphone access denied. Please allow microphone permissions in your browser.");
      } else if (event.error === 'no-speech') {
         return;
      } else {
         alert(`Voice input error: ${event.error}`);
      }
    };
    
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputPrompt((prev) => {
        const spacer = prev.length > 0 ? ' ' : '';
        return prev + spacer + transcript;
      });
    };
    
    recognitionRef.current = recognition;
    recognition.start();
  };

  // Main Pipeline
  const startPipeline = async () => {
    if (!inputPrompt.trim()) return;
    setShowTerminal(true); // Auto-open terminal on start

    // Reset
    setProjectState({ status: 'working', currentAgent: AgentRole.ARCHITECT, progress: 10, prompt: inputPrompt });
    setArtifacts({});
    dispatchLogs({ type: 'CLEAR' });
    
    try {
      // 1. Architect
      addLog(AgentRole.ARCHITECT, `Analyzing request: "${inputPrompt}" with ${config.theme} theme...`, 'thinking');
      // Thinking budget added in services/ai.ts
      const architecture = await runArchitectAgent(inputPrompt, config);
      setArtifacts(prev => ({ ...prev, architecture }));
      addLog(AgentRole.ARCHITECT, "Architecture blueprint complete.", 'success');
      
      // 1.5. Designer (Parallel-ish)
      setProjectState(prev => ({ ...prev, currentAgent: AgentRole.DESIGNER, progress: 25 }));
      addLog(AgentRole.DESIGNER, "Generating UI visual concepts...", 'thinking');
      const designMockup = await runDesignerAgent(inputPrompt, config);
      if (designMockup) {
        setArtifacts(prev => ({ ...prev, designMockup }));
        addLog(AgentRole.DESIGNER, "UI mockup generated.", 'success');
      } else {
        addLog(AgentRole.DESIGNER, "Skipping visual mockup (service busy).", 'info');
      }

      // 1.8 Collaboration Phase (Review)
      setProjectState(prev => ({ ...prev, currentAgent: AgentRole.DEVELOPER, progress: 40 }));
      addLog(AgentRole.DEVELOPER, "Reviewing architecture for implementation details...", 'thinking');
      
      const developerQuestion = await runDeveloperReview(inputPrompt, architecture);
      let enhancedArchitecture = architecture;

      if (developerQuestion) {
          addLog(AgentRole.DEVELOPER, `Clarification needed: "${developerQuestion}"`, 'info');
          addLog(AgentRole.ARCHITECT, "Consulting...", 'thinking');
          
          const architectAnswer = await runArchitectConsultation(developerQuestion, architecture);
          addLog(AgentRole.ARCHITECT, `Guidance: ${architectAnswer}`, 'success');
          
          const consultation: Consultation = { question: developerQuestion, answer: architectAnswer };
          setArtifacts(prev => ({ ...prev, consultations: [consultation] }));
          
          enhancedArchitecture += `\n\n## Developer Consultation\n**Q:** ${developerQuestion}\n**A:** ${architectAnswer}`;
      } else {
          addLog(AgentRole.DEVELOPER, "Architecture is clear. Proceeding to code.", 'success');
      }

      // 2. Developer
      setProjectState(prev => ({ ...prev, progress: 50 }));
      addLog(AgentRole.DEVELOPER, `Initializing ${config.theme} environment with ${config.libraries.join(', ') || 'standard'} stack...`, 'thinking');
      const code = await runDeveloperAgent(inputPrompt, enhancedArchitecture, config);
      
      const initialVersion: CodeVersion = {
        version: 1,
        content: code,
        timestamp: Date.now(),
        description: 'Initial Generation'
      };

      setArtifacts(prev => ({ 
        ...prev, 
        code, 
        codeHistory: [initialVersion],
        activeVersion: 1
      }));
      addLog(AgentRole.DEVELOPER, "Core implementation finished.", 'success');

      // 3. Debugger
      setProjectState(prev => ({ ...prev, currentAgent: AgentRole.DEBUGGER, progress: 75 }));
      addLog(AgentRole.DEBUGGER, "Scanning code for vulnerabilities...", 'thinking');
      const debugReport = await runDebuggerAgent(code);
      setArtifacts(prev => ({ ...prev, debugReport }));
      addLog(AgentRole.DEBUGGER, "Code review complete.", 'success');

      // 4. QA
      setProjectState(prev => ({ ...prev, currentAgent: AgentRole.QA, progress: 95 }));
      addLog(AgentRole.QA, "Generating test plan...", 'thinking');
      const qaReport = await runQAAgent(inputPrompt, architecture);
      setArtifacts(prev => ({ ...prev, qaReport }));
      addLog(AgentRole.QA, "Validation complete.", 'success');

      // Done
      setProjectState(prev => ({ ...prev, status: 'completed', currentAgent: null, progress: 100 }));
      addLog(AgentRole.ARCHITECT, "System ready for deployment.", 'success');
      
    } catch (error: any) {
      setProjectState(prev => ({ ...prev, status: 'error', currentAgent: null }));
      addLog(AgentRole.ARCHITECT, `Critical Failure: ${error.message}`, 'error');
    }
  };

  const handleRefineCode = async (instructions: string) => {
    if (!artifacts.code) return;
    setIsRefining(true);
    addLog(AgentRole.DEVELOPER, `Refining code: "${instructions}"...`, 'thinking');

    try {
      const newCode = await runRefineAgent(artifacts.code, instructions);
      const newVersionNumber = (artifacts.codeHistory?.length || 0) + 1;
      const newVersion: CodeVersion = {
        version: newVersionNumber,
        content: newCode,
        timestamp: Date.now(),
        description: instructions
      };

      setArtifacts(prev => ({
        ...prev,
        code: newCode,
        codeHistory: [...(prev.codeHistory || []), newVersion],
        activeVersion: newVersionNumber
      }));

      addLog(AgentRole.DEVELOPER, `Version ${newVersionNumber} deployed.`, 'success');
    } catch (error: any) {
      addLog(AgentRole.DEVELOPER, `Refinement failed: ${error.message}`, 'error');
    } finally {
      setIsRefining(false);
    }
  };

  const handleRevertCode = (version: CodeVersion) => {
    setArtifacts(prev => ({ 
        ...prev, 
        code: version.content,
        activeVersion: version.version
    }));
    addLog(AgentRole.DEVELOPER, `Reverted preview to v${version.version}.`, 'info');
  };

  const handleReset = () => {
    setProjectState({ status: 'idle', currentAgent: null, progress: 0, prompt: '' });
    setInputPrompt('');
    setArtifacts({});
    dispatchLogs({ type: 'CLEAR' });
    setConfig({ theme: 'Modern', libraries: [], logoUrl: undefined });
  };

  const showAgents = projectState.status !== 'idle' || logs.length > 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#020617] text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 overflow-x-hidden transition-colors duration-300 perspective-1000">
      
      {/* Background Decor */}
      <motion.div 
        style={{ x: bgX, y: bgY }}
        className="fixed inset-0 bg-grid z-0 opacity-10 dark:opacity-20 pointer-events-none"
      ></motion.div>
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-blue-600/5 dark:bg-blue-600/10 rounded-full blur-[120px] pointer-events-none z-0"></div>
      <div className="fixed bottom-0 right-1/4 w-96 h-96 bg-purple-600/5 dark:bg-purple-600/10 rounded-full blur-[120px] pointer-events-none z-0"></div>

      <Header 
        logoRotateX={logoRotateX}
        logoRotateY={logoRotateY}
        showTerminal={showTerminal}
        setShowTerminal={setShowTerminal}
        theme={theme}
        toggleTheme={toggleTheme}
        hasSavedProject={hasSavedProject}
        projectStatus={projectState.status}
        onLoadSave={loadSavedProject}
        logoUrl={config.logoUrl}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-12 flex flex-col gap-16 relative z-10">
        
        <HeroSection 
          inputPrompt={inputPrompt}
          setInputPrompt={setInputPrompt}
          isListening={isListening}
          projectStatus={projectState.status}
          onStart={startPipeline}
          onVoiceInput={handleVoiceInput}
          config={config}
          setConfig={setConfig}
        />

        <StatusSection 
          showAgents={showAgents}
          showTerminal={showTerminal}
          projectState={projectState}
          logs={logs}
          config={config}
          dispatchLogs={dispatchLogs}
          setShowTerminal={setShowTerminal}
        />

        {projectState.status === 'completed' && (
          <ResultsSection 
            artifacts={artifacts}
            onRefine={handleRefineCode}
            onRevert={handleRevertCode}
            isRefining={isRefining}
            onReset={handleReset}
            config={config}
          />
        )}
      </main>
      
      <Footer />
    </div>
  );
}

export default App;
