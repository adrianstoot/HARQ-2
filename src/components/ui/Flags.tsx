import React from 'react';

/**
 * Refined miniature vector flags for ES / EN language switcher.
 * Styled with muted architectural gallery tones inside subtle rounded frames.
 */
export const FlagES: React.FC<{ className?: string }> = ({ className = 'w-4 h-3' }) => (
  <svg
    viewBox="0 0 24 16"
    className={`inline-block rounded-[2px] overflow-hidden ring-1 ring-white/20 shrink-0 ${className}`}
    aria-hidden="true"
  >
    <rect width="24" height="16" fill="#8E2429" />
    <rect y="4" width="24" height="8" fill="#D8CFC2" />
    <circle cx="7.5" cy="8" r="1.7" fill="#6E1D21" />
  </svg>
);

export const FlagEN: React.FC<{ className?: string }> = ({ className = 'w-4 h-3' }) => (
  <svg
    viewBox="0 0 24 16"
    className={`inline-block rounded-[2px] overflow-hidden ring-1 ring-white/20 shrink-0 ${className}`}
    aria-hidden="true"
  >
    <rect width="24" height="16" fill="#1C2D4A" />
    <path d="M0,0 L24,16 M24,0 L0,16" stroke="#E5E7EB" strokeWidth="2.6" />
    <path d="M0,0 L24,16 M24,0 L0,16" stroke="#8E2429" strokeWidth="1.1" />
    <path d="M12,0 V16 M0,8 H24" stroke="#F4F4F5" strokeWidth="4.2" />
    <path d="M12,0 V16 M0,8 H24" stroke="#8E2429" strokeWidth="2.2" />
  </svg>
);
