import React from 'react';

export const SkipLink: React.FC = () => {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only fixed top-4 left-4 z-[100] px-6 py-3 rounded-lg bg-cyan text-jet font-bold shadow-lg ring-4 ring-amethyst transition"
    >
      Skip to main content
    </a>
  );
};
