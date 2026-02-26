
import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 dark:border-white/5 py-8 text-center bg-white dark:bg-[#020617] transition-colors duration-300 relative z-20">
      <p className="text-slate-500 dark:text-slate-600 text-sm">
        &copy; {new Date().getFullYear()} HRS CodeForge. All systems operational.
      </p>
    </footer>
  );
};
