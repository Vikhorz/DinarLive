import React from 'react';
import { useTheme } from '../hooks/useTheme';
import type { Translation } from '../types';

interface ThemeToggleProps {
  t: Translation;
}

const SunIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
  </svg>
);

const MoonIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
  </svg>
);

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ t }) => {
  const { theme, toggleTheme } = useTheme();
  const isDarkMode = theme === 'dark';
  const label = isDarkMode ? t.switchToLightMode : t.switchToDarkMode;

  return (
    <button
      onClick={toggleTheme}
      className="theme-surface-muted theme-border theme-text-primary theme-focus rounded-lg border p-2 transition-transform duration-200 hover:rotate-[15deg] focus:outline-none"
      aria-label={label}
      aria-pressed={isDarkMode}
      title={label}
    >
      {isDarkMode ? <SunIcon /> : <MoonIcon />}
    </button>
  );
};
