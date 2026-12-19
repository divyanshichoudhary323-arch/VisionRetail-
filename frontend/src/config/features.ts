// Turn the simple blind-friendly home on/off without touching any other code.
export const SIMPLE_MODE = import.meta.env.VITE_SIMPLE_MODE === 'true';

// Voice assistant is ON by default. Set VITE_VOICE_AGENT=false to turn it off.
export const VOICE_AGENT = import.meta.env.VITE_VOICE_AGENT !== 'false';