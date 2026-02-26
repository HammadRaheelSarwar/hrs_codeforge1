

export enum AgentRole {
  ARCHITECT = 'ARCHITECT',
  DESIGNER = 'DESIGNER',
  DEVELOPER = 'DEVELOPER',
  DEBUGGER = 'DEBUGGER',
  QA = 'QA_TESTER'
}

export interface Agent {
  id: AgentRole;
  name: string;
  description: string;
  icon: string;
  color: string;
}

export interface LogEntry {
  id: string;
  timestamp: number;
  agent: AgentRole;
  message: string;
  type: 'info' | 'success' | 'error' | 'thinking';
}

export interface ProjectState {
  status: 'idle' | 'working' | 'completed' | 'error';
  currentAgent: AgentRole | null;
  progress: number; // 0 to 100
  prompt: string;
}

export interface CodeVersion {
  version: number;
  content: string;
  timestamp: number;
  description: string;
}

export interface Consultation {
  question: string;
  answer: string;
}

export interface Artifacts {
  architecture?: string;
  designMockup?: string;
  code?: string;
  codeHistory?: CodeVersion[];
  activeVersion?: number;
  debugReport?: string;
  qaReport?: string;
  consultations?: Consultation[];
}

export type DesignTheme = 'Modern' | 'Cyberpunk' | 'Minimalist' | 'Retro' | 'Corporate' | 'Playful' | 'Dracula' | 'Solarized' | 'Monokai';

export interface ProjectConfig {
  theme: DesignTheme;
  libraries: string[]; // e.g., 'Three.js', 'Chart.js'
  logoUrl?: string;
}