
import React, { useState, useEffect, useRef, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import { Artifacts, CodeVersion, ProjectConfig } from '../types';
import { FileCode, Bug, ClipboardList, Play, Copy, Check, Smartphone, Tablet, Monitor, History, Wand2, X, Save, Download, LayoutTemplate, GitCompare, FileType, FileJson, Layers, BarChart3, Palette, Image as ImageIcon, Settings, ListOrdered, WrapText, Type, MoveVertical, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ResultViewerProps {
  artifacts: Artifacts;
  onRefine?: (instructions: string) => void;
  onRevert?: (version: CodeVersion) => void;
  isRefining?: boolean;
  config: ProjectConfig;
}

interface ParsedFile {
  name: string;
  language: string;
  content: string;
}

interface DiffPart {
  value: string;
  added?: boolean;
  removed?: boolean;
}

interface EditorSettings {
  lineNumbers: boolean;
  wordWrap: boolean;
  fontSize: number;
  fontFamily: string;
  lineHeight: number;
}

// --- Simple Syntax Highlighter for Dracula Theme ---
const HighlightedCode = ({ code, language }: { code: string, language: string }) => {
  const tokens = useMemo(() => {
    if (!code) return null;
    
    // Regex to split code into tokens: Comments, Strings, Numbers, Keywords, HTML Tags
    // Note: The order matters.
    const regex = /((?:\/\/[^\n]*)|(?:\/\*[\s\S]*?\*\/)|(?:\/\*[\s\S]*?)|(?:`(?:[^`\\]|\\.)*`)|(?:"(?:[^"\\]|\\.)*")|(?:'(?:[^'\\]|\\.)*')|\b(?:\d+(?:\.\d+)?)\b|\b(?:const|let|var|function|return|if|else|for|while|switch|case|break|default|import|export|from|class|extends|new|try|catch|finally|async|await|static|this|super|void|typeof|delete|in|of|instanceof|true|false|null|undefined|console|window|document)\b|<\/?[a-zA-Z0-9-]+(?:>|(?=\s))|[{}[\](),.:;])/g;

    // Split keeps separators if captured in parentheses in the regex
    const parts = code.split(regex);
    
    return parts.map((part, i) => {
        if (!part) return null;
        
        let color = "text-[#f8f8f2]"; // Default Foreground
        
        if (part.startsWith("//") || part.startsWith("/*")) {
            color = "text-[#6272a4] italic"; // Comment (Slate Blue)
        } else if (part.match(/^["'`]/)) {
            color = "text-[#f1fa8c]"; // String (Yellow)
        } else if (part.match(/^\d+/) || part.match(/^(true|false|null|undefined)$/)) {
            color = "text-[#bd93f9]"; // Number/Constant (Purple)
        } else if (part.match(/^(const|let|var|function|return|if|else|for|while|switch|case|break|default|import|export|from|class|extends|new|try|catch|finally|async|await|static|this|super|void|typeof|delete|in|of|instanceof)$/)) {
            color = "text-[#ff79c6] font-semibold"; // Keyword (Pink)
        } else if (part.match(/^(console|window|document)$/)) {
            color = "text-[#8be9fd] italic"; // Built-ins (Cyan)
        } else if (part.startsWith("<") && (part.endsWith(">") || !part.includes(" "))) {
             color = "text-[#ff79c6]"; // HTML Tag (Pink)
        }
        
        return <span key={i} className={color}>{part}</span>;
    });
  }, [code]);

  return <>{tokens}</>;
};

export const ResultViewer: React.FC<ResultViewerProps> = ({ artifacts, onRefine, onRevert, isRefining, config }) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'code' | 'design' | 'arch' | 'debug' | 'qa' | 'stats'>('code');
  const [activeFile, setActiveFile] = useState<string>('index.html');
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [viewMode, setViewMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  
  // History & Refine State
  const [showHistory, setShowHistory] = useState(false);
  const [showRefineInput, setShowRefineInput] = useState(false);
  const [refinePrompt, setRefinePrompt] = useState('');
  const [showDiff, setShowDiff] = useState(false);
  
  // File Search State
  const [fileSearchQuery, setFileSearchQuery] = useState('');

  // Editor Settings
  const [editorSettings, setEditorSettings] = useState<EditorSettings>(() => {
    const saved = localStorage.getItem('hrs_codeforge_editor_settings');
    if (saved) {
        try {
            return JSON.parse(saved);
        } catch (e) {
            console.error("Failed to parse saved editor settings", e);
        }
    }
    return {
        lineNumbers: true,
        wordWrap: false,
        fontSize: 13,
        fontFamily: "'JetBrains Mono', monospace",
        lineHeight: 1.6
    };
  });
  
  const [showEditorSettings, setShowEditorSettings] = useState(false);
  
  const historyRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);

  // Persist settings
  useEffect(() => {
    localStorage.setItem('hrs_codeforge_editor_settings', JSON.stringify(editorSettings));
  }, [editorSettings]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (historyRef.current && !historyRef.current.contains(event.target as Node)) {
        setShowHistory(false);
      }
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        setShowEditorSettings(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Simple Markdown Styler
  const MarkdownComponents = {
    code({ node, inline, className, children, ...props }: any) {
      const match = /language-(\w+)/.exec(className || '');
      return !inline ? (
        <div className="relative group my-6 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700/50 shadow-md dark:shadow-2xl transition-transform duration-300 hover:scale-[1.01]">
          <div className="px-4 py-2 bg-slate-100 dark:bg-slate-950/80 backdrop-blur-sm text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
            <span className="font-mono">{match?.[1] || 'Code'}</span>
          </div>
          <pre className="p-4 bg-slate-50 dark:bg-[#0d1117] overflow-x-auto text-sm text-slate-800 dark:text-slate-300 font-mono leading-relaxed">
            <code className={className} {...props}>
              {children}
            </code>
          </pre>
        </div>
      ) : (
        <code className="bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 px-1.5 py-0.5 rounded text-sm font-mono" {...props}>
          {children}
        </code>
      );
    },
    h1: ({children}: any) => <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-6 mt-8 pb-3 border-b border-slate-200 dark:border-slate-800">{children}</h1>,
    h2: ({children}: any) => <h2 className="text-xl font-semibold text-cyan-600 dark:text-cyan-400 mb-4 mt-8 flex items-center gap-2">{children}</h2>,
    h3: ({children}: any) => <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-3 mt-6">{children}</h3>,
    p: ({children}: any) => <p className="text-slate-600 dark:text-slate-400 mb-4 leading-7 text-[15px]">{children}</p>,
    ul: ({children}: any) => <ul className="list-disc list-outside text-slate-600 dark:text-slate-400 mb-6 ml-5 space-y-2">{children}</ul>,
    li: ({children}: any) => <li className="pl-1">{children}</li>,
  };

  // --- Parsing Logic ---
  const parseCodeToFiles = (markdown: string): ParsedFile[] => {
    const files: ParsedFile[] = [];
    if (!markdown) return files;

    const lines = markdown.split('\n');
    let currentFile: Partial<ParsedFile> | null = null;
    let inBlock = false;

    for (const line of lines) {
      // Regex to catch ```html, ``` css, etc. allowing for spaces
      const blockStart = line.trim().match(/^```\s*(\w+)?/);
      
      if (blockStart) {
        if (inBlock) {
          // End of block (```)
          if (currentFile && currentFile.content) {
            currentFile.content = currentFile.content.trim();
            files.push(currentFile as ParsedFile);
          }
          currentFile = null;
          inBlock = false;
        } else {
          // Start of block
          inBlock = true;
          const language = blockStart[1] ? blockStart[1].toLowerCase() : 'text';
          let name = 'unknown';

          if (language === 'html') name = 'index.html';
          else if (language === 'css') name = 'styles.css';
          else if (['js', 'javascript', 'jsx'].includes(language)) name = 'script.js';
          else name = `file.${language}`;

          currentFile = { name, language, content: '' };
        }
      } else if (inBlock && currentFile) {
        currentFile.content += line + '\n';
      }
    }

    // Fallback if no blocks found but content exists (single file mode backward compatibility)
    if (files.length === 0 && markdown.trim().length > 0) {
      if (markdown.includes('<!DOCTYPE html>')) {
        return [{ name: 'index.html', language: 'html', content: markdown }];
      }
      return [{ name: 'notes.txt', language: 'text', content: markdown }];
    }

    return files;
  };

  const files = useMemo(() => parseCodeToFiles(artifacts.code || ''), [artifacts.code]);

  // Filter files based on search query
  const filteredFiles = useMemo(() => {
    if (!fileSearchQuery) return files;
    return files.filter(f => f.name.toLowerCase().includes(fileSearchQuery.toLowerCase()));
  }, [files, fileSearchQuery]);

  // Set default active file
  useEffect(() => {
    if (files.length > 0 && !files.find(f => f.name === activeFile)) {
      if (files.find(f => f.name === 'index.html')) {
        setActiveFile('index.html');
      } else {
        setActiveFile(files[0].name);
      }
    }
  }, [files, activeFile]);

  // --- Preview Logic ---
  const getCompiledHtml = () => {
    const htmlFile = files.find(f => f.name === 'index.html');
    const cssFile = files.find(f => f.name === 'styles.css');
    const jsFile = files.find(f => f.name === 'script.js');

    if (!htmlFile) return null;

    let html = htmlFile.content;

    // Inject CSS
    if (cssFile) {
      if (html.includes('</head>')) {
        html = html.replace('</head>', `<style>${cssFile.content}</style></head>`);
      } else if (html.includes('<head>')) {
        html = html.replace('<head>', `<head><style>${cssFile.content}</style>`);
      } else {
        html = `<style>${cssFile.content}</style>${html}`;
      }
      // Remove external link if present (regex to catch variations)
      html = html.replace(/<link[^>]*href=["']styles?\.css["'][^>]*>/g, '');
    }

    // Inject JS
    if (jsFile) {
      // Remove external script tag
      html = html.replace(/<script[^>]*src=["']script\.js["'][^>]*><\/script>/g, '');
      
      // Inject at end of body
      if (html.includes('</body>')) {
        html = html.replace('</body>', `<script type="text/babel">${jsFile.content}</script></body>`);
      } else {
        html += `<script type="text/babel">${jsFile.content}</script>`;
      }
    }

    // Ensure Viewport (Responsive Meta Tag)
    if (!html.includes('name="viewport"')) {
      const viewportTag = '<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />';
      if (html.includes('<head>')) {
        html = html.replace('<head>', `<head>${viewportTag}`);
      } else if (html.includes('<html>')) {
        html = html.replace('<html>', `<html><head>${viewportTag}</head>`);
      } else {
        // Very raw HTML case
        html = `<head>${viewportTag}</head>${html}`;
      }
    }

    // Ensure Full Height & Margin Reset (Crucial for full-screen apps)
    if (!html.includes('height:100%') && !html.includes('height: 100%')) {
        const resetStyle = '<style>html,body{height:100%;width:100%;margin:0;padding:0;overflow-x:hidden;}</style>';
        if (html.includes('</head>')) {
            html = html.replace('</head>', `${resetStyle}</head>`);
        } else {
            html = `${resetStyle}${html}`;
        }
    }

    return html;
  };

  const previewHtml = useMemo(() => getCompiledHtml(), [files]);

  // --- Stats Logic ---
  const stats = useMemo(() => {
    const totalLines = files.reduce((acc, f) => acc + f.content.split('\n').length, 0);
    const totalChars = files.reduce((acc, f) => acc + f.content.length, 0);
    const fileCount = files.length;
    
    // Mock complexity score based on chars
    const complexityScore = Math.min(100, Math.floor(totalChars / 100));
    
    return { totalLines, totalChars, fileCount, complexityScore };
  }, [files]);


  // --- Custom Simple Diff Logic (Replaces 'diff' library) ---
  const computeSimpleDiff = (oldText: string, newText: string): DiffPart[] => {
    if (!oldText && !newText) return [];
    if (!oldText) return [{ value: newText, added: true }];
    if (!newText) return [{ value: oldText, removed: true }];

    const oldLines = oldText.split('\n');
    const newLines = newText.split('\n');
    const result: DiffPart[] = [];
    
    let i = 0, j = 0;
    
    while (i < oldLines.length || j < newLines.length) {
       if (i < oldLines.length && j < newLines.length && oldLines[i] === newLines[j]) {
         result.push({ value: oldLines[i] + '\n' });
         i++;
         j++;
       } else if (j < newLines.length && (i >= oldLines.length || !oldLines.includes(newLines[j], i))) {
          result.push({ value: newLines[j] + '\n', added: true });
          j++;
       } else if (i < oldLines.length) {
          result.push({ value: oldLines[i] + '\n', removed: true });
          i++;
       }
    }
    return result;
  };

  const currentVersion = artifacts.activeVersion || (artifacts.codeHistory ? artifacts.codeHistory.length : 1);
  const hasHistory = artifacts.codeHistory && artifacts.codeHistory.length > 1;

  // --- Diff Logic ---
  const diffChanges = useMemo(() => {
    if (!showDiff || !artifacts.codeHistory || artifacts.codeHistory.length < 2) return [];
    
    // Find active version index
    const activeVerIndex = artifacts.codeHistory.findIndex(v => v.version === currentVersion);
    
    // If active is V1 (index 0), or not found, we can't show diff against previous
    if (activeVerIndex <= 0) return []; 

    try {
      const previousVersionCode = artifacts.codeHistory[activeVerIndex - 1].content;
      const prevFiles = parseCodeToFiles(previousVersionCode);
      
      const prevFileContent = prevFiles.find(f => f.name === activeFile)?.content || '';
      const currentFileContent = files.find(f => f.name === activeFile)?.content || '';

      return computeSimpleDiff(prevFileContent, currentFileContent);
    } catch (e) {
      console.error("Diff calculation failed:", e);
      return [{ value: "Error comparing versions.", added: false, removed: false }];
    }
  }, [showDiff, artifacts.codeHistory, currentVersion, activeFile, files]);

  const handleCopyCode = async () => {
    const contentToCopy = files.find(f => f.name === activeFile)?.content || '';
    if (!contentToCopy) return;
    try {
      await navigator.clipboard.writeText(contentToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };
  
  const handleSaveProject = () => {
    try {
      const dataToSave = { artifacts, config, timestamp: Date.now() };
      localStorage.setItem('hrs_codeforge_project', JSON.stringify(dataToSave));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('Failed to save project:', err);
      alert('Failed to save project to local storage. Quota might be exceeded.');
    }
  };

  const handleDownload = () => {
    if (!previewHtml) return;
    const blob = new Blob([previewHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'project.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleRefineSubmit = () => {
    if (onRefine && refinePrompt.trim()) {
      onRefine(refinePrompt);
      setRefinePrompt('');
      setShowRefineInput(false);
      setShowDiff(false);
    }
  };

  // Icons Helper
  const getFileIcon = (name: string) => {
    if (name.endsWith('html')) return <FileCode size={14} className="text-orange-500 dark:text-orange-400" />;
    if (name.endsWith('css')) return <FileType size={14} className="text-blue-500 dark:text-blue-400" />;
    if (name.endsWith('js')) return <FileJson size={14} className="text-yellow-500 dark:text-yellow-400" />;
    return <FileCode size={14} />;
  };

  const TabButton = ({ id, label, icon: Icon, colorClass, activeClass }: any) => (
    <motion.button
      onClick={() => setActiveTab(id)}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.95 }}
      className={`
        relative flex items-center gap-2 px-5 py-3 text-xs font-medium transition-all duration-300
        ${activeTab === id ? 'text-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'}
      `}
    >
      <Icon size={14} className={activeTab === id ? colorClass : 'text-slate-400 dark:text-slate-500'} />
      <span className="relative z-10">{label}</span>
      {activeTab === id && (
        <motion.span 
          layoutId="activeTabIndicator"
          className={`absolute inset-0 bg-slate-100 dark:bg-white/5 border-b-2 ${activeClass.split(' ').find((c: string) => c.startsWith('border')) || 'border-blue-500'} rounded-t-lg z-0`}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          style={{ borderBottomColor: 'currentColor', borderBottomWidth: 2 }}
        ></motion.span>
      )}
    </motion.button>
  );

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full bg-white dark:bg-[#0F1117] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col h-[750px] shadow-2xl relative transition-colors duration-300"
    >
      
      {/* Window Header / Toolbar */}
      <div className="h-14 flex items-center justify-between px-4 bg-slate-50 dark:bg-[#0d0f14] border-b border-slate-200 dark:border-slate-800 shrink-0 overflow-x-auto no-scrollbar">
         
         <div className="flex items-center gap-1">
             <TabButton id="preview" label="Preview" icon={Play} colorClass="text-pink-500 dark:text-pink-400" activeClass="border-pink-500" />
             <div className="w-[1px] h-4 bg-slate-200 dark:bg-slate-800 mx-1"></div>
             <TabButton id="code" label="Code" icon={FileCode} colorClass="text-blue-500 dark:text-blue-400" activeClass="border-blue-500" />
             <TabButton id="design" label="Design" icon={Palette} colorClass="text-fuchsia-500 dark:text-fuchsia-400" activeClass="border-fuchsia-500" />
             <TabButton id="arch" label="Arch" icon={LayoutTemplate} colorClass="text-purple-500 dark:text-purple-400" activeClass="border-purple-500" />
             <TabButton id="debug" label="Debug" icon={Bug} colorClass="text-yellow-500 dark:text-yellow-400" activeClass="border-yellow-500" />
             <TabButton id="qa" label="QA" icon={ClipboardList} colorClass="text-emerald-500 dark:text-emerald-400" activeClass="border-emerald-500" />
             <TabButton id="stats" label="Stats" icon={BarChart3} colorClass="text-indigo-500 dark:text-indigo-400" activeClass="border-indigo-500" />
         </div>

         {/* Actions */}
         <div className="flex items-center gap-2 pl-4">
            {/* Diff Toggle */}
            {activeTab === 'code' && hasHistory && currentVersion > 1 && (
              <motion.button
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowDiff(!showDiff)}
                className={`flex items-center gap-2 px-3 py-1.5 border rounded text-xs transition-all ${showDiff ? 'bg-orange-500/10 border-orange-500/50 text-orange-500 dark:text-orange-400' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700/50 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                title="Compare with previous version"
              >
                <GitCompare size={14} />
                {showDiff ? 'Hide Diff' : 'Diff View'}
              </motion.button>
            )}

            <motion.button
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleSaveProject}
              className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/50 rounded text-xs text-slate-500 dark:text-slate-400 transition-all hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-600"
            >
              {saved ? <Check size={14} className="text-emerald-500" /> : <Save size={14} />}
              {saved ? 'Saved' : 'Save'}
            </motion.button>

            {artifacts.code && (
              <motion.button
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleDownload}
                className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/50 rounded text-xs text-slate-500 dark:text-slate-400 transition-all hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-600"
                title="Download Project (Bundled HTML)"
              >
                <Download size={14} />
                Download
              </motion.button>
            )}

            {artifacts.codeHistory && artifacts.codeHistory.length > 0 && (
                <div className="relative" ref={historyRef}>
                    <motion.button
                        whileHover={{ scale: 1.05, y: -2 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setShowHistory(!showHistory)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/50 rounded text-xs text-slate-500 dark:text-slate-400 transition-all hover:text-slate-900 dark:hover:text-white"
                    >
                        <History size={14} />
                        <span className="font-mono">v{currentVersion}</span>
                    </motion.button>
                    {/* History Dropdown */}
                    <AnimatePresence>
                    {showHistory && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 10, scale: 0.95 }}
                          className="absolute top-full right-0 mt-2 w-72 bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 rounded-lg shadow-2xl z-50 overflow-hidden ring-1 ring-black/5 dark:ring-white/10"
                        >
                            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                Version History
                            </div>
                            <div className="max-h-64 overflow-y-auto">
                                {[...(artifacts.codeHistory || [])].reverse().map((ver) => (
                                    <button
                                        key={ver.version}
                                        onClick={() => {
                                            if (onRevert) onRevert(ver);
                                            setShowHistory(false);
                                            setShowDiff(false);
                                        }}
                                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-white/5 border-b border-slate-100 dark:border-white/5 flex flex-col gap-1 group transition-colors ${ver.version === currentVersion ? 'bg-blue-50/50 dark:bg-blue-500/10' : ''}`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className={`text-sm font-mono font-bold ${ver.version === currentVersion ? 'text-blue-600 dark:text-blue-400' : 'text-slate-700 dark:text-slate-300'}`}>v{ver.version}.0</span>
                                            {ver.version === currentVersion && <Check size={12} className="text-blue-600 dark:text-blue-400" />}
                                        </div>
                                        <span className="text-xs text-slate-500 truncate group-hover:text-slate-700 dark:group-hover:text-slate-400 transition-colors">{ver.description}</span>
                                        <span className="text-[10px] text-slate-400 dark:text-slate-600 font-mono">{new Date(ver.timestamp).toLocaleTimeString()}</span>
                                    </button>
                                ))}
                            </div>
                        </motion.div>
                    )}
                    </AnimatePresence>
                </div>
            )}

            {onRefine && (
                <motion.button
                    whileHover={{ scale: 1.05, y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowRefineInput(true)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 dark:bg-blue-600/10 hover:bg-blue-100 dark:hover:bg-blue-600/20 border border-blue-200 dark:border-blue-500/50 rounded text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-all shadow-sm"
                >
                    <Wand2 size={14} />
                    Refine
                </motion.button>
            )}
         </div>
      </div>

      {/* Refine Overlay */}
      {showRefineInput && (
        <div className="absolute inset-0 bg-slate-900/50 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white dark:bg-[#0f1117] border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl p-6 relative ring-1 ring-black/5 dark:ring-white/10"
            >
                <button onClick={() => setShowRefineInput(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"><X size={18} /></button>
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
                        <Wand2 size={20}/> 
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">Refine Output</h3>
                </div>
                
                <textarea
                    value={refinePrompt}
                    onChange={(e) => setRefinePrompt(e.target.value)}
                    placeholder="Describe changes (e.g., 'Make the header sticky', 'Change color scheme to dark mode')"
                    className="w-full bg-slate-50 dark:bg-[#050608] border border-slate-200 dark:border-slate-800 rounded-lg p-4 text-slate-900 dark:text-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 min-h-[120px] mb-6 text-sm resize-none placeholder:text-slate-400 dark:placeholder:text-slate-600"
                    autoFocus
                />
                <div className="flex justify-end gap-3">
                    <button 
                        onClick={() => setShowRefineInput(false)}
                        className="px-4 py-2 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
                    >
                        Cancel
                    </button>
                    <motion.button 
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleRefineSubmit}
                        disabled={isRefining || !refinePrompt.trim()}
                        className="px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-lg text-sm font-medium transition-all shadow-lg shadow-blue-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isRefining ? 'Processing...' : 'Generate Update'}
                    </motion.button>
                </div>
            </motion.div>
        </div>
      )}

      {/* Content Area */}
      <div className="flex-1 overflow-hidden relative bg-slate-50 dark:bg-[#050608] flex transition-colors duration-300">
        
        {/* Preview Tab */}
        {activeTab === 'preview' && previewHtml ? (
           <div className="w-full h-full flex flex-col">
             {/* Preview Toolbar */}
             <div className="h-10 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A0C10] flex items-center justify-center gap-4 px-4 shrink-0 transition-colors duration-300">
                <div className="flex bg-slate-100 dark:bg-slate-900/50 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <button onClick={() => setViewMode('mobile')} className={`p-1.5 rounded-md transition-all ${viewMode === 'mobile' ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 shadow-sm' : 'text-slate-500 dark:text-slate-600 hover:text-slate-700 dark:hover:text-slate-400'}`}><Smartphone size={14} /></button>
                    <button onClick={() => setViewMode('tablet')} className={`p-1.5 rounded-md transition-all ${viewMode === 'tablet' ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 shadow-sm' : 'text-slate-500 dark:text-slate-600 hover:text-slate-700 dark:hover:text-slate-400'}`}><Tablet size={14} /></button>
                    <button onClick={() => setViewMode('desktop')} className={`p-1.5 rounded-md transition-all ${viewMode === 'desktop' ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 shadow-sm' : 'text-slate-500 dark:text-slate-600 hover:text-slate-700 dark:hover:text-slate-400'}`}><Monitor size={14} /></button>
                </div>
                <div className="h-5 w-[1px] bg-slate-200 dark:bg-slate-800"></div>
                <div className="text-[10px] text-slate-500 dark:text-slate-600 font-mono flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                   LIVE_SERVER_ACTIVE
                </div>
             </div>

             <div className="flex-1 overflow-auto bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-slate-100 dark:bg-slate-950 flex justify-center py-8 px-4 transition-colors duration-300">
                <div 
                    className={`bg-white transition-all duration-500 shadow-2xl origin-top overflow-hidden ${
                        viewMode === 'mobile' ? 'w-[375px] h-[667px] rounded-[2rem] border-[8px] border-slate-800 dark:border-[#1e293b] ring-1 ring-black/10 dark:ring-white/10' : 
                        viewMode === 'tablet' ? 'w-[768px] h-[1024px] rounded-xl border-[4px] border-slate-800 dark:border-[#1e293b] ring-1 ring-black/10 dark:ring-white/10' : 
                        'w-full h-full rounded-none border-0'
                    }`}
                >
                   <iframe 
                    title="Live Preview"
                    className="w-full h-full bg-white"
                    srcDoc={previewHtml}
                    sandbox="allow-scripts allow-modals allow-forms allow-popups allow-same-origin"
                   />
                </div>
             </div>
           </div>
        ) : activeTab === 'code' ? (
           <div className="flex w-full h-full">
               {/* File Explorer Sidebar */}
               <div className="w-48 bg-slate-50 dark:bg-[#0a0c10] border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 transition-colors duration-300">
                  <div className="p-2 border-b border-slate-200 dark:border-slate-800">
                    <div className="relative group">
                       <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 dark:group-focus-within:text-blue-400 transition-colors" size={12} />
                       <input 
                         type="text" 
                         value={fileSearchQuery}
                         onChange={(e) => setFileSearchQuery(e.target.value)}
                         placeholder="Search files..."
                         className="w-full pl-7 pr-2 py-1.5 bg-slate-100 dark:bg-slate-900 border border-transparent focus:border-blue-500 dark:focus:border-blue-500 rounded text-xs outline-none text-slate-700 dark:text-slate-300 placeholder:text-slate-400 dark:placeholder:text-slate-600 transition-all"
                       />
                       {fileSearchQuery && (
                          <button 
                            onClick={() => setFileSearchQuery('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                          >
                            <X size={10} />
                          </button>
                       )}
                    </div>
                  </div>
                  
                  <div className="px-3 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                     <Layers size={12} /> Files
                  </div>
                  
                  <div className="flex-1 overflow-y-auto">
                     {filteredFiles.length > 0 ? filteredFiles.map(file => (
                         <motion.button
                           layout
                           initial={{ opacity: 0, x: -10 }}
                           animate={{ opacity: 1, x: 0 }}
                           whileHover={{ x: 4, backgroundColor: "rgba(59, 130, 246, 0.05)" }}
                           whileTap={{ scale: 0.98 }}
                           key={file.name}
                           onClick={() => setActiveFile(file.name)}
                           className={`relative w-full flex items-center gap-2 px-3 py-2 text-xs transition-colors border-l-2 ${
                               activeFile === file.name 
                               ? 'border-transparent text-blue-600 dark:text-blue-400 font-medium' 
                               : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                           }`}
                         >
                            {activeFile === file.name && (
                                <motion.div
                                    layoutId="activeFileHighlight"
                                    className="absolute inset-0 bg-blue-500/10 dark:bg-blue-500/20 border-l-2 border-blue-500"
                                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                                />
                            )}
                            <span className="relative z-10 flex items-center gap-2">
                                {getFileIcon(file.name)}
                                <span className="truncate font-mono">{file.name}</span>
                            </span>
                         </motion.button>
                     )) : (
                        <div className="px-3 py-4 text-center text-xs text-slate-400 italic">
                           No files match "{fileSearchQuery}"
                        </div>
                     )}
                  </div>
               </div>

               {/* Code Editor Area */}
               <div className="flex-1 overflow-hidden flex flex-col bg-[#282a36] relative">
                    {/* Note: Code editor now uses Dracula Dark (#282a36) regardless of theme */}
                    {files.length > 0 ? (
                        <>
                             {/* Code Toolbar */}
                             <div className="h-9 border-b border-[#21222c] bg-[#21222c] flex items-center justify-between px-4 select-none relative z-20">
                                <span className="text-xs text-[#f8f8f2] font-mono">{activeFile}</span>
                                
                                <div className="flex items-center gap-4">
                                  {/* Editor Settings */}
                                  <div className="relative" ref={settingsRef}>
                                     <button 
                                        onClick={() => setShowEditorSettings(!showEditorSettings)}
                                        className={`flex items-center gap-1.5 text-[10px] ${showEditorSettings ? 'text-[#f8f8f2]' : 'text-[#6272a4]'} hover:text-[#f8f8f2] transition-colors`}
                                        title="Editor Settings"
                                     >
                                        <Settings size={12} />
                                     </button>
                                     <AnimatePresence>
                                        {showEditorSettings && (
                                            <motion.div 
                                                initial={{ opacity: 0, y: 5, scale: 0.95 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: 5, scale: 0.95 }}
                                                className="absolute top-full right-0 mt-2 w-64 bg-[#21222c] border border-[#44475a] rounded-lg shadow-xl z-50 p-2 text-[#f8f8f2]"
                                            >
                                                <div className="text-[10px] font-bold text-[#6272a4] uppercase tracking-wider mb-2 px-2">Editor Settings</div>
                                                
                                                {/* Toggles */}
                                                <button 
                                                    onClick={() => setEditorSettings(s => ({ ...s, lineNumbers: !s.lineNumbers }))}
                                                    className="w-full flex items-center justify-between px-2 py-1.5 hover:bg-[#44475a] rounded text-xs mb-1"
                                                >
                                                    <span className="flex items-center gap-2"><ListOrdered size={12} className="text-[#50fa7b]" /> Line Numbers</span>
                                                    <span className={`w-8 h-4 rounded-full flex items-center p-0.5 transition-colors ${editorSettings.lineNumbers ? 'bg-[#50fa7b] justify-end' : 'bg-[#44475a] justify-start'}`}>
                                                        <span className="w-3 h-3 bg-white rounded-full shadow-sm" />
                                                    </span>
                                                </button>

                                                <button 
                                                    onClick={() => setEditorSettings(s => ({ ...s, wordWrap: !s.wordWrap }))}
                                                    className="w-full flex items-center justify-between px-2 py-1.5 hover:bg-[#44475a] rounded text-xs mb-1"
                                                >
                                                    <span className="flex items-center gap-2"><WrapText size={12} className="text-[#8be9fd]" /> Word Wrap</span>
                                                    <span className={`w-8 h-4 rounded-full flex items-center p-0.5 transition-colors ${editorSettings.wordWrap ? 'bg-[#8be9fd] justify-end' : 'bg-[#44475a] justify-start'}`}>
                                                        <span className="w-3 h-3 bg-white rounded-full shadow-sm" />
                                                    </span>
                                                </button>
                                                
                                                {/* Font Size */}
                                                <div className="px-2 py-1.5 mb-1">
                                                    <div className="flex items-center gap-2 text-xs mb-2"><Type size={12} className="text-[#ff79c6]" /> Font Size</div>
                                                    <div className="flex bg-[#282a36] rounded p-0.5 border border-[#44475a]">
                                                        {[12, 13, 14, 16].map(size => (
                                                            <button
                                                                key={size}
                                                                onClick={() => setEditorSettings(s => ({...s, fontSize: size}))}
                                                                className={`flex-1 text-[10px] py-1 rounded ${editorSettings.fontSize === size ? 'bg-[#44475a] text-white shadow-sm' : 'text-[#6272a4] hover:text-[#f8f8f2]'}`}
                                                            >
                                                                {size}px
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>

                                                {/* Typography Section */}
                                                <div className="px-2 py-1.5 border-t border-[#44475a] mt-1 pt-2">
                                                    <div className="flex items-center gap-2 text-xs mb-2 text-[#6272a4] font-bold uppercase tracking-wider">Typography</div>
                                                    
                                                    {/* Font Family */}
                                                    <div className="mb-2">
                                                        <label className="text-[10px] text-[#6272a4] mb-1 block">Font Family</label>
                                                        <select 
                                                            value={editorSettings.fontFamily}
                                                            onChange={(e) => setEditorSettings(s => ({...s, fontFamily: e.target.value}))}
                                                            className="w-full bg-[#282a36] text-[#f8f8f2] text-[10px] border border-[#44475a] rounded p-1.5 outline-none focus:border-[#bd93f9]"
                                                        >
                                                            <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
                                                            <option value="'Fira Code', monospace">Fira Code</option>
                                                            <option value="'Source Code Pro', monospace">Source Code Pro</option>
                                                            <option value="Consolas, Monaco, monospace">Consolas</option>
                                                            <option value="'Courier New', monospace">Courier New</option>
                                                        </select>
                                                    </div>

                                                    {/* Line Height */}
                                                    <div className="mb-1">
                                                        <label className="text-[10px] text-[#6272a4] mb-1 block flex items-center gap-1"><MoveVertical size={10} /> Line Height</label>
                                                        <div className="flex bg-[#282a36] rounded p-0.5 border border-[#44475a]">
                                                            {[1.2, 1.6, 2.0].map(lh => (
                                                                <button
                                                                    key={lh}
                                                                    onClick={() => setEditorSettings(s => ({...s, lineHeight: lh}))}
                                                                    className={`flex-1 text-[10px] py-1 rounded ${editorSettings.lineHeight === lh ? 'bg-[#44475a] text-white shadow-sm' : 'text-[#6272a4] hover:text-[#f8f8f2]'}`}
                                                                >
                                                                    {lh === 1.2 ? 'Compact' : lh === 1.6 ? 'Normal' : 'Relaxed'}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>

                                            </motion.div>
                                        )}
                                     </AnimatePresence>
                                  </div>

                                  {!showDiff && (
                                    <button
                                        onClick={handleCopyCode}
                                        className="flex items-center gap-1.5 text-[10px] text-[#6272a4] hover:text-[#f8f8f2] transition-colors group"
                                    >
                                        <motion.span
                                            animate={copied ? { scale: [1, 1.2, 1] } : {}}
                                            transition={{ duration: 0.3 }}
                                        >
                                            {copied ? <Check size={12} className="text-[#50fa7b]"/> : <Copy size={12} className="group-hover:text-[#8be9fd] transition-colors"/>}
                                        </motion.span>
                                        {copied ? 'COPIED' : 'COPY'}
                                    </button>
                                  )}
                                </div>
                             </div>
                             
                             {/* Code Content */}
                             <div className="flex-1 relative overflow-hidden bg-[#282a36]">
                                <div 
                                    className={`absolute inset-0 overflow-auto custom-scrollbar flex`} 
                                    style={{ 
                                        fontSize: `${editorSettings.fontSize}px`,
                                        fontFamily: editorSettings.fontFamily,
                                        lineHeight: editorSettings.lineHeight
                                    }}
                                >
                                    {/* Line Numbers Gutter */}
                                    {editorSettings.lineNumbers && !showDiff && (
                                        <div 
                                          className="sticky left-0 z-10 bg-[#282a36] text-[#6272a4] border-r border-[#44475a] px-3 text-right select-none min-h-full py-4 flex flex-col items-end"
                                          style={{ minWidth: '3.5rem' }}
                                        >
                                           {Array.from({length: (files.find(f => f.name === activeFile)?.content || '').split('\n').length}).map((_, i) => (
                                              <div key={i}>{i + 1}</div>
                                           ))}
                                        </div>
                                    )}

                                    <div className={`p-4 ${editorSettings.wordWrap ? 'whitespace-pre-wrap break-all' : 'whitespace-pre'} min-h-full flex-1 w-full font-mono`}>
                                        {showDiff ? (
                                            <div className="text-xs">
                                                {diffChanges.map((part, index) => {
                                                    const color = part.added ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500 pl-2' : part.removed ? 'bg-red-500/10 text-red-400 border-l-2 border-red-500 pl-2 opacity-70' : 'text-slate-400 opacity-60 pl-2.5';
                                                    return (
                                                    <span key={index} className={`${color} whitespace-pre-wrap block`}>
                                                        {part.value}
                                                    </span>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <HighlightedCode 
                                                code={files.find(f => f.name === activeFile)?.content || ''} 
                                                language={files.find(f => f.name === activeFile)?.language || 'text'} 
                                            />
                                        )}
                                    </div>
                                </div>
                             </div>
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-slate-600">
                             <FileCode size={48} className="mb-4 opacity-20" />
                             <p>No code generated yet.</p>
                        </div>
                    )}
               </div>
           </div>
        ) : activeTab === 'design' ? (
           <div className="w-full h-full flex flex-col items-center justify-center bg-slate-50 dark:bg-[#050608] p-8">
              {artifacts.designMockup ? (
                 <div className="max-w-4xl w-full flex flex-col items-center">
                    <div className="bg-white dark:bg-slate-900 p-2 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800">
                       <img src={artifacts.designMockup} alt="UI Mockup" className="rounded-lg w-full h-auto max-h-[600px] object-cover" />
                    </div>
                    <div className="mt-4 flex gap-4">
                       <a 
                         href={artifacts.designMockup} 
                         download="mockup.png"
                         className="flex items-center gap-2 px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 rounded-lg text-sm font-medium transition-colors"
                       >
                          <Download size={16} /> Download Image
                       </a>
                    </div>
                    <p className="mt-6 text-slate-500 text-sm max-w-lg text-center">
                       This is an AI-generated mockup of your application's interface. The actual implementation (Code tab) may vary slightly to ensure responsiveness and functionality.
                    </p>
                 </div>
              ) : (
                 <div className="flex flex-col items-center text-slate-500 dark:text-slate-600">
                    <ImageIcon size={48} className="mb-4 opacity-50" />
                    <p>No design mockup generated.</p>
                 </div>
              )}
           </div>
        ) : activeTab === 'stats' ? (
            <div className="flex-1 p-8 overflow-y-auto animate-in fade-in duration-300">
                <div className="max-w-2xl mx-auto">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Project Analytics</h2>
                    
                    <div className="grid grid-cols-2 gap-4 mb-8">
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.1 }}
                          whileHover={{ scale: 1.02, y: -5, boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)" }}
                          className="bg-white dark:bg-[#0d1117] border border-slate-200 dark:border-slate-800 p-5 rounded-xl shadow-sm cursor-default transition-shadow"
                        >
                            <div className="text-slate-500 text-xs font-medium uppercase tracking-wider mb-2">Total Files</div>
                            <div className="text-3xl font-mono text-slate-900 dark:text-white">{stats.fileCount}</div>
                        </motion.div>
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.2 }}
                          whileHover={{ scale: 1.02, y: -5, boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)" }}
                          className="bg-white dark:bg-[#0d1117] border border-slate-200 dark:border-slate-800 p-5 rounded-xl shadow-sm cursor-default transition-shadow"
                        >
                            <div className="text-slate-500 text-xs font-medium uppercase tracking-wider mb-2">Total Lines</div>
                            <div className="text-3xl font-mono text-blue-600 dark:text-blue-400">{stats.totalLines}</div>
                        </motion.div>
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.3 }}
                          whileHover={{ scale: 1.02, y: -5, boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)" }}
                          className="bg-white dark:bg-[#0d1117] border border-slate-200 dark:border-slate-800 p-5 rounded-xl shadow-sm cursor-default transition-shadow"
                        >
                            <div className="text-slate-500 text-xs font-medium uppercase tracking-wider mb-2">Character Count</div>
                            <div className="text-3xl font-mono text-purple-600 dark:text-purple-400">{(stats.totalChars / 1024).toFixed(1)}kb</div>
                        </motion.div>
                         <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.4 }}
                          whileHover={{ scale: 1.02, y: -5, boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)" }}
                          className="bg-white dark:bg-[#0d1117] border border-slate-200 dark:border-slate-800 p-5 rounded-xl shadow-sm cursor-default transition-shadow"
                        >
                            <div className="text-slate-500 text-xs font-medium uppercase tracking-wider mb-2">Complexity Score</div>
                            <div className="text-3xl font-mono text-emerald-600 dark:text-emerald-400">{stats.complexityScore}/100</div>
                        </motion.div>
                    </div>

                    <div className="bg-white dark:bg-[#0d1117] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
                        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-300 mb-4">File Breakdown</h3>
                        <div className="space-y-4">
                            {files.map(f => {
                                const percentage = Math.min(100, (f.content.length / stats.totalChars) * 100);
                                return (
                                    <div key={f.name}>
                                        <div className="flex justify-between text-xs mb-1">
                                            <span className="text-slate-600 dark:text-slate-400 font-mono">{f.name}</span>
                                            <span className="text-slate-500">{percentage.toFixed(1)}%</span>
                                        </div>
                                        <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                            <div 
                                                className={`h-full rounded-full ${f.name.endsWith('css') ? 'bg-blue-500' : f.name.endsWith('js') ? 'bg-yellow-500' : 'bg-orange-500'}`}
                                                style={{ width: `${percentage}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>
            </div>
        ) : (
          <div className="flex-1 h-full overflow-y-auto p-8 animate-in fade-in duration-300 custom-scrollbar w-full">
            <div className="max-w-5xl mx-auto">
               {['arch', 'debug', 'qa'].includes(activeTab) && (
                    artifacts[activeTab === 'arch' ? 'architecture' : activeTab === 'debug' ? 'debugReport' : 'qaReport'] ? (
                        <ReactMarkdown components={MarkdownComponents}>
                            {artifacts[activeTab === 'arch' ? 'architecture' : activeTab === 'debug' ? 'debugReport' : 'qaReport'] || ''}
                        </ReactMarkdown>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-64 text-slate-500 dark:text-slate-600">
                             <p>Waiting for agent output...</p>
                        </div>
                    )
               )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};
