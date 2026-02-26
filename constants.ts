
import { Agent, AgentRole, DesignTheme } from './types';

export const AGENTS: Agent[] = [
  { id: AgentRole.ARCHITECT, name: 'Architect', description: 'System Design', icon: 'brain', color: '#a855f7' }, 
  { id: AgentRole.DESIGNER, name: 'Designer', description: 'UI Visualization', icon: 'palette', color: '#ec4899' },
  { id: AgentRole.DEVELOPER, name: 'Developer', description: 'Implementation', icon: 'code', color: '#3b82f6' }, 
  { id: AgentRole.DEBUGGER, name: 'Debugger', description: 'Security & Fixes', icon: 'bug', color: '#eab308' }, 
  { id: AgentRole.QA, name: 'QA Tester', description: 'Quality Assurance', icon: 'clipboard', color: '#22c55e' }, 
];

export const AVAILABLE_LIBRARIES = [
  'Three.js', 'Chart.js', 'Framer Motion', 'FontAwesome'
];

export const AVAILABLE_THEMES: DesignTheme[] = [
  'Modern', 'Cyberpunk', 'Minimalist', 'Retro', 'Corporate', 'Playful', 'Dracula', 'Solarized', 'Monokai'
];

export const THEME_DESCRIPTIONS: Record<string, string> = {
  'Modern': 'Clean, spacious, uses whites and grays with soft shadows. Best for SaaS and startups.',
  'Cyberpunk': 'Dark mode, neon colors, glitch effects, and sharp edges. Best for gaming or crypto.',
  'Minimalist': 'Strict black & white, focus on typography and negative space. Best for portfolios.',
  'Retro': 'Pixel art style, beige backgrounds, brutalist borders. Best for nostalgia projects.',
  'Corporate': 'Professional, trustworthy blue/gray palettes, dense information. Best for enterprise.',
  'Playful': 'Bright colors, rounded corners, bouncy animations. Best for consumer apps.',
  'Dracula': 'Popular dark theme. High contrast, vampire-themed colors (purple, pink, green).',
  'Solarized': 'Precision color scheme. Low contrast, distinct teal/blue hues. Easy on the eyes.',
  'Monokai': 'Vibrant, high contrast, dark theme. Bright pinks, greens, and yellows on dark grey.'
};

export const LIBRARY_DESCRIPTIONS: Record<string, string> = {
  'Three.js': 'JavaScript 3D library. Select this if you need 3D models or immersive scenes.',
  'Chart.js': 'Simple yet flexible charting. Select this for dashboards and data visualization.',
  'Framer Motion': 'Production-ready motion library. Select this for complex animations and gestures.',
  'FontAwesome': 'The internet\'s icon library. Select this if you need specific social or UI icons.'
};
