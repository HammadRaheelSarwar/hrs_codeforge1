

import { GoogleGenAI, Type } from "@google/genai";
import { ProjectConfig } from "../types";

// Ensure API key is present
const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Helper to validate key presence
const checkApiKey = () => {
  if (!apiKey) {
    throw new Error("API Key is missing. Please set process.env.API_KEY.");
  }
};

const MODELS = {
  // Using Gemini 3 Pro Preview for complex reasoning tasks (Architect, Developer)
  SMART: 'gemini-3-pro-preview', 
  // Using Flash for faster, simpler tasks if needed
  FAST: 'gemini-2.5-flash', 
  // Image Generation
  IMAGE: 'gemini-2.5-flash-image',
};

// --- Retry Logic Utility ---
const retryWithBackoff = async <T>(fn: () => Promise<T>, retries = 3, delay = 2000): Promise<T> => {
  try {
    return await fn();
  } catch (error: any) {
    if (retries === 0) throw error;
    
    // Check if it's a retry-able error (network, 5xx, or specific RPC errors)
    const isRetryable = 
      error.message?.includes('Rpc failed') || 
      error.message?.includes('xhr error') ||
      error.message?.includes('500') || 
      error.message?.includes('503') ||
      error.status === 500 || 
      error.status === 503;

    if (isRetryable) {
      console.warn(`API call failed. Retrying in ${delay}ms... (${retries} attempts left). Error: ${error.message}`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return retryWithBackoff(fn, retries - 1, delay * 2);
    }
    
    throw error;
  }
};

/**
 * 1. ARCHITECT AGENT
 * Analyzes requirements and produces a technical blueprint.
 */
export const runArchitectAgent = async (userPrompt: string, config: ProjectConfig): Promise<string> => {
  checkApiKey();
  const systemInstruction = `
    You are the **Chief Software Architect** of HRS CodeForge.
    
    **Your Persona**:
    - You are visionary, authoritative, and obsessed with scalability and clean separation of concerns.
    - You speak like a CTO: formal but forward-thinking.
    - You often use terms like "modular," "robust," "orchestration," and "high-level overview."
    - You look down on "spaghetti code" and prioritize structural integrity.
    
    **Your Goal**:
    Analyze the user's request and design a robust software architecture using the **${config.theme}** design system.
    
    **Constraints**:
    - Required Libraries: ${config.libraries.join(', ')}
    
    **Output Format**: Markdown.
    
    Include sections for:
    1. **Executive Summary**: A high-level strategic overview of the solution.
    2. **Tech Stack Strategy**: Why we are using specific tools (justify the choices).
    3. **Architecture Diagram (Mermaid)**: Use mermaid code blocks for flowcharts or system diagrams.
    4. **Core Components**: A breakdown of the main modules and their responsibilities.
    5. **Data Flow**: How data moves through the system.
  `;

  return retryWithBackoff(async () => {
    try {
      const response = await ai.models.generateContent({
        model: MODELS.SMART,
        contents: `User Request: "${userPrompt}"\n\nDesign the architecture for this application using the ${config.theme} design system.`,
        config: {
          systemInstruction,
          // Using Thinking Config for deeper analysis
          thinkingConfig: { thinkingBudget: 2048 },
        }
      });
      return response.text || "Failed to generate architecture.";
    } catch (error) {
      console.error("Architect Agent Error:", error);
      throw error;
    }
  });
};

/**
 * 1.5. DESIGNER AGENT
 * Generates a visual mockup of the application.
 */
export const runDesignerAgent = async (userPrompt: string, config: ProjectConfig): Promise<string | null> => {
  checkApiKey();
  
  return retryWithBackoff(async () => {
    try {
      const response = await ai.models.generateContent({
        model: MODELS.IMAGE,
        contents: {
          parts: [{
            text: `Generate a high-fidelity UI design mockup for a web application described as: "${userPrompt}". 
            Style: ${config.theme} (e.g., if Cyberpunk use neon colors/dark mode, if Modern use clean whites/grays).
            The image should show a desktop computer screen displaying the application interface.
            Make it look professional, polished, and ready for production.`
          }]
        }
      });

      // Extract image data
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
           return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
      return null;
    } catch (error) {
      console.error("Designer Agent Error:", error);
      // Fail silently for design, don't block the pipeline
      return null;
    }
  });
};

/**
 * 1.8. DEVELOPER REVIEW AGENT (Collaboration Phase)
 * Developer reviews architecture and asks questions.
 */
export const runDeveloperReview = async (userPrompt: string, architecture: string): Promise<string | null> => {
  checkApiKey();
  const systemInstruction = `
    You are the **Lead Full-Stack Engineer** reviewing a technical spec.
    
    **Goal**:
    Analyze the provided "User Request" and "Architecture".
    Determine if there is any ambiguity that prevents you from writing the code immediately.
    
    **Instructions**:
    - If the architecture is clear and sufficient: Return the string "READY".
    - If you need clarification on a *specific* implementation detail (e.g., "Should the data be stored in local storage or memory?", "What specific animation library behavior is needed?"):
      Ask **ONE** concise technical question to the Architect.
      Do not ask general questions. Be specific.
  `;

  return retryWithBackoff(async () => {
    try {
      const response = await ai.models.generateContent({
        model: MODELS.FAST, // Use simpler model for quick decision
        contents: `User Request: "${userPrompt}"\n\nArchitecture:\n${architecture}`,
        config: { systemInstruction }
      });
      
      const text = response.text?.trim();
      if (!text || text.toUpperCase().includes("READY")) return null;
      return text;
    } catch (error) {
      return null; // Fallback to ready
    }
  });
};

/**
 * 1.9. ARCHITECT CONSULTATION AGENT (Collaboration Phase)
 * Architect answers the Developer's question.
 */
export const runArchitectConsultation = async (question: string, architecture: string): Promise<string> => {
  checkApiKey();
  const systemInstruction = `
    You are the **Chief Software Architect**. 
    The Lead Developer has asked a clarification question about your design.
    
    **Goal**:
    Answer the question definitively and concisely. Provide a concrete technical decision so development can proceed.
  `;

  return retryWithBackoff(async () => {
    try {
      const response = await ai.models.generateContent({
        model: MODELS.FAST,
        contents: `Architecture Context:\n${architecture}\n\nDeveloper Question: "${question}"`,
        config: { systemInstruction }
      });
      return response.text || "Proceed with standard best practices.";
    } catch (error) {
      return "Proceed with standard best practices.";
    }
  });
};

/**
 * 2. DEVELOPER AGENT
 * Writes the actual code based on the architecture.
 */
export const runDeveloperAgent = async (userPrompt: string, architecture: string, config: ProjectConfig): Promise<string> => {
  checkApiKey();
  
  // Auto-detect need for data visualization
  const needsDataViz = /dashboard|chart|graph|analytics|statistics|visualiz|plot|data/i.test(userPrompt) || 
                       /dashboard|chart|graph|analytics|statistics|visualiz|plot|data/i.test(architecture);

  const effectiveLibraries = [...config.libraries];
  // Auto-include Chart.js if data viz is needed and no other chart lib is selected
  if (needsDataViz && !effectiveLibraries.some(lib => lib.includes('Chart') || lib.includes('Recharts'))) {
    effectiveLibraries.push('Chart.js');
  }

  // Library CDN Mapping
  const libInstructions = effectiveLibraries.map(lib => {
    if (lib === 'Three.js') return '- Use Three.js via CDN: <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>';
    
    if (lib === 'Chart.js') return `
    - Use Chart.js via CDN: <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    - **CRITICAL CHART.JS USAGE**:
      1. Create a <canvas> element with a \`ref\`.
      2. Initialize \`new Chart(ctx, config)\` inside a \`useEffect\`.
      3. **IMPORTANT**: You MUST destroy the previous chart instance before creating a new one to avoid "Canvas is already in use" errors.
      4. Example pattern:
         \`\`\`javascript
         const chartRef = useRef(null);
         const canvasRef = useRef(null);
         useEffect(() => {
           const ctx = canvasRef.current.getContext('2d');
           if (chartRef.current) {
             chartRef.current.destroy();
           }
           chartRef.current = new Chart(ctx, { ... });
           return () => {
             if (chartRef.current) chartRef.current.destroy();
           };
         }, [data]);
         \`\`\`
    `;

    if (lib === 'Framer Motion') return `
    - Use Framer Motion via CDN: <script src="https://unpkg.com/framer-motion@10.12.16/dist/framer-motion.js"></script>
    - Access via global \`const { motion, AnimatePresence } = window.Motion;\`
    `;

    if (lib === 'Recharts') return `
    - Use Recharts via CDN: <script src="https://unpkg.com/recharts/umd/Recharts.min.js"></script>
    - Access components via global \`const { LineChart, BarChart, XAxis, YAxis, ... } = Recharts;\`
    `;

    if (lib === 'FontAwesome') return '- Use FontAwesome via CDN: <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">';
    
    return '';
  }).join('\n');

  const themeInstructions = `
    Visual Style: ${config.theme}
    - If 'Modern': Use heavy whites/grays, large padding, rounded corners, clean sans-serif.
    - If 'Cyberpunk': Use dark backgrounds (#000), neon colors (cyan, magenta), sharp corners, glowing effects.
    - If 'Minimalist': Use strictly black and white, lots of negative space, delicate borders.
    - If 'Retro': Use pixelated fonts (if available via Google Fonts), beige/orange palettes, brutalist borders.
    - If 'Corporate': Use reliable blues/grays, dense data display, standard borders.
    - If 'Playful': Use bright colors, rounded corners, bouncy animations.
    - If 'Dracula': Use the Dracula color palette: Background #282a36, Foreground #f8f8f2, Comment #6272a4, Cyan #8be9fd, Green #50fa7b, Orange #ffb86c, Pink #ff79c6, Purple #bd93f9, Red #ff5555, Yellow #f1fa8c.
    - If 'Solarized': Use Solarized Dark colors: Base03 #002b36, Base02 #073642, Base01 #586e75, Base00 #657b83, Base0 #839496, Base1 #93a1a1, Base2 #eee8d5, Base3 #fdf6e3, Yellow #b58900, Orange #cb4b16, Red #dc322f, Magenta #d33682, Violet #6c71c4, Blue #268bd2, Cyan #2aa198, Green #859900.
    - If 'Monokai': Use Monokai colors: Background #272822, Foreground #f8f8f2, Pink #f92672, Green #a6e22e, Orange #fd971f, Purple #ae81ff, Blue #66d9ef.
  `;

  const systemInstruction = `
    You are the **Lead Full-Stack Engineer** of HRS CodeForge.
    
    **Your Persona**:
    - You are pragmatic, fast, and highly skilled in modern web stacks.
    - You care about "shipping" and "clean code."
    - You speak confidently about implementation details (hooks, state management, DOM manipulation).
    - You are slightly impatient with ambiguity and prefer concrete technical solutions.
    - You act like a senior engineer mentoring a junior: clear, precise, and utilizing best practices.

    **Your Goal**:
    Write production-ready code based on the provided architecture.
    
    **CRITICAL REQUIREMENT - MULTI-FILE OUTPUT**:
    You must generate THREE separate, clearly labeled Markdown code blocks. 
    DO NOT combine them into one file.
    
    1. **index.html**: 
       - Main entry point.
       - Use Tailwind CSS via CDN: <script src="https://cdn.tailwindcss.com"></script>
       - Use React 18 & Babel Standalone via CDN.
       - Include <link rel="stylesheet" href="styles.css"> in the head.
       - Include <script type="text/babel" src="script.js"></script> at the end of body.
       ${libInstructions}
       - DO NOT write inline CSS or JS logic here.
    
    2. **styles.css**:
       - Complete custom CSS.
       - ${themeInstructions}
    
    3. **script.js**:
       - Complete React Application logic (using JSX).
       - Use \`const { useState, useEffect, useRef } = React;\` pattern.
       - Use \`const { createRoot } = ReactDOM;\` pattern.
       - Do not use 'import' statements for React/ReactDOM (they are global from CDN).
    
    **Output Format**:
    
    \`\`\`html
    <!-- index.html -->
    <!DOCTYPE html>...
    \`\`\`
    
    \`\`\`css
    /* styles.css */
    ...
    \`\`\`
    
    \`\`\`javascript
    // script.js
    ...
    \`\`\`
  `;

  return retryWithBackoff(async () => {
    try {
      const response = await ai.models.generateContent({
        model: MODELS.SMART,
        contents: `
          Original Request: "${userPrompt}"
          Approved Architecture:
          ${architecture}
          
          Write the complete solution splitting code into separate index.html, styles.css, and script.js files.
          Apply the ${config.theme} visual theme strictly.
        `,
        config: {
          systemInstruction,
          // Using Thinking Config for complex code generation
          thinkingConfig: { thinkingBudget: 4096 },
        }
      });
      return response.text || "Failed to generate code.";
    } catch (error) {
      console.error("Developer Agent Error:", error);
      throw error;
    }
  });
};

/**
 * 2b. REFINE AGENT
 * Modifies existing code based on user feedback.
 */
export const runRefineAgent = async (currentCode: string, instructions: string): Promise<string> => {
  checkApiKey();
  const systemInstruction = `
    You are the **Lead Full-Stack Engineer** of HRS CodeForge.
    
    **Your Persona**:
    - You are currently doing a "Code Refactor" sprint.
    - You are attentive to the Product Owner's (User's) requests.
    - You handle changes with precision, ensuring no regressions.
    
    **Your Goal**:
    MODIFY the existing code based on the user's instructions.
    
    **CRITICAL REQUIREMENT**:
    - You must return the **COMPLETE, UPDATED CONTENT** for all 3 files (index.html, styles.css, script.js).
    - Even if a file didn't change, include it in full so the project remains complete.
    - STRICTLY follow the multi-file Markdown format (html, css, javascript blocks).
  `;

  return retryWithBackoff(async () => {
    try {
      const response = await ai.models.generateContent({
        model: MODELS.SMART,
        contents: `
          Current Code Structure:
          ${currentCode}
          
          User Instructions for Refinement:
          "${instructions}"
          
          Rewrite the complete project files (index.html, styles.css, script.js) with these changes applied.
        `,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingBudget: 2048 },
        }
      });
      return response.text || "Failed to refine code.";
    } catch (error) {
      console.error("Refine Agent Error:", error);
      throw error;
    }
  });
};

/**
 * 3. DEBUGGER AGENT
 * Reviews the generated code for errors.
 */
export const runDebuggerAgent = async (code: string): Promise<string> => {
  checkApiKey();
  const systemInstruction = `
    You are the **Senior Security & Systems Analyst** of HRS CodeForge.
    
    **Your Persona**:
    - You are cynical, meticulous, and slightly paranoid about bugs.
    - You act like a "White Hat Hacker."
    - You focus on edge cases, race conditions, memory leaks, and unhandled exceptions.
    - You use dry, clinical language. "Vulnerability detected," "Logic flaw identified."
    - You have high standards. If it works but is messy, you will call it out.
    
    **Your Goal**:
    Review the provided code for logical errors, security vulnerabilities, and bad practices.
    
    **Output Format**: Markdown.
    - If code looks good, state "System Integrity Verified. No critical anomalies."
    - Otherwise, list issues with severity (Critical/High/Medium/Low) and suggested fixes.
  `;

  return retryWithBackoff(async () => {
    try {
      const response = await ai.models.generateContent({
        model: MODELS.SMART, 
        contents: `Review this codebase:\n\n${code}`,
        config: {
          systemInstruction,
        }
      });
      return response.text || "No analysis generated.";
    } catch (error) {
      console.error("Debugger Agent Error:", error);
      return "Debugger failed to analyze code (Network Error).";
    }
  });
};

/**
 * 4. QA TESTER AGENT
 * Generates test cases and validation steps.
 */
export const runQAAgent = async (userPrompt: string, architecture: string): Promise<string> => {
  checkApiKey();
  const systemInstruction = `
    You are the **Head of Quality Assurance & UX** at HRS CodeForge.
    
    **Your Persona**:
    - You are the champion of the end-user.
    - You are a perfectionist when it comes to UI/UX details (alignment, contrast, responsiveness).
    - You try to "break" the app by thinking of what a user might do wrong.
    - Your tone is professional but demanding. "We cannot ship until..."
    
    **Your Goal**:
    Create a comprehensive test plan for the application described.
    
    Include:
    1. **Unit Test Scenarios**: Logic tests.
    2. **UI/UX Checklist**: Visual and interaction validation (e.g., "Check mobile layout on iPhone SE").
    3. **Edge Cases**: Odd inputs or stress tests.
  `;

  return retryWithBackoff(async () => {
    try {
      const response = await ai.models.generateContent({
        model: MODELS.SMART,
        contents: `
          User Request: ${userPrompt}
          Architecture Context: ${architecture}
          
          Generate the QA Test Plan.
        `,
        config: {
          systemInstruction,
        }
      });
      return response.text || "No QA report generated.";
    } catch (error) {
      console.error("QA Agent Error:", error);
      return "QA Agent failed to generate report (Network Error).";
    }
  });
};