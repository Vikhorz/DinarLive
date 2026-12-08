import React, { useEffect, useRef } from 'react';
import type { Translation } from '../types';

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  t: Translation;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses = {
  sm: 'max-w-sm',
  md: 'max-w-2xl',
  lg: 'max-w-4xl',
};

const CloseIcon: React.FC = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

export const Dialog: React.FC<DialogProps> = ({ isOpen, onClose, title, children, t, footer, size = 'sm' }) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedElementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const activeElement = document.activeElement;
    previouslyFocusedElementRef.current = activeElement instanceof HTMLElement ? activeElement : null;

    const focusableElements = dialogRef.current?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    (focusableElements?.[0] ?? dialogRef.current)?.focus();

    return () => {
      const previouslyFocusedElement = previouslyFocusedElementRef.current;
      if (previouslyFocusedElement?.isConnected) {
        previouslyFocusedElement.focus();
      }
      previouslyFocusedElementRef.current = null;
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleDialogKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') return;

    const focusableElements = dialogRef.current?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    const firstFocusableElement = focusableElements?.[0];
    const lastFocusableElement = focusableElements?.[focusableElements.length - 1];

    if (!firstFocusableElement || !lastFocusableElement) {
      event.preventDefault();
      dialogRef.current?.focus();
      return;
    }

    if (!dialogRef.current?.contains(document.activeElement)) {
      event.preventDefault();
      (event.shiftKey ? lastFocusableElement : firstFocusableElement).focus();
    } else if (event.shiftKey && document.activeElement === firstFocusableElement) {
      event.preventDefault();
      lastFocusableElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastFocusableElement) {
      event.preventDefault();
      firstFocusableElement.focus();
    }
  };

  return (
    <div
      className="theme-backdrop fixed inset-0 z-[70] flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
      onKeyDown={handleDialogKeyDown}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
    >
      <div
        ref={dialogRef}
        className={`dialog-panel theme-surface-card theme-border relative flex w-full ${sizeClasses[size]} flex-col overflow-hidden rounded-lg border p-6 shadow-2xl animate-scale-in sm:p-7`}
        onClick={(e) => e.stopPropagation()}
        tabIndex={-1}
      >
        <div className="mb-5 flex shrink-0 items-start justify-between gap-4">
          <div>
            <p className="theme-text-secondary font-data text-[11px] font-black uppercase">DinarLive</p>
            <h2 id="dialog-title" className="theme-text-primary mt-1 text-xl font-black sm:text-2xl">
              {title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="theme-text-secondary theme-hover-soft rounded-lg p-2 transition-colors"
            aria-label={t.closeButton}
          >
            <CloseIcon />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">{children}</div>

        {footer === undefined ? (
          <div className="mt-6 shrink-0 text-center">
            <button
              onClick={onClose}
              className="theme-surface-inverted theme-border-strong w-full rounded-lg border px-4 py-3 font-black transition-colors"
            >
              {t.closeButton}
            </button>
          </div>
        ) : (
          footer && <div className="mt-6 shrink-0 text-center">{footer}</div>
        )}

        <style>{`
          .dialog-panel {
            max-height: calc(100vh - 2rem);
            max-height: calc(100dvh - 2rem);
          }

          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }

          @keyframes scaleIn {
            from { opacity: 0; transform: scale(0.96) translateY(12px); }
            to { opacity: 1; transform: scale(1) translateY(0); }
          }

          .animate-fade-in { animation: fadeIn 0.25s ease-out forwards; }
          .animate-scale-in { animation: scaleIn 0.25s ease-out forwards; }
        `}</style>
      </div>
    </div>
  );
};
