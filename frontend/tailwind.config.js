/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Required 6-color system for VisionRetail
        jet: {
          DEFAULT: '#0B0B0F',
          surface: '#121218',
        },
        amethyst: {
          DEFAULT: '#6C3B9B',
          hover: '#582E80',
          light: '#834FBA',
        },
        cyan: {
          DEFAULT: '#00E5FF',
          hover: '#33EBFF',
          glow: 'rgba(0, 229, 255, 0.25)',
        },
        silver: {
          DEFAULT: '#DCE3EA',
          muted: '#9EABC0',
          dark: '#6F7E94',
        },
        aubergine: {
          DEFAULT: '#321A3D',
          border: '#4A275B',
          hover: '#3D204A',
        },
        marigold: {
          DEFAULT: '#FFC247',
          hover: '#E5AA35',
          soft: 'rgba(255, 194, 71, 0.15)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'focus-cyan': '0 0 0 3px #00E5FF',
        'focus-cyan-inset': 'inset 0 0 0 2px #00E5FF',
        'card-glow': '0 4px 20px -2px rgba(108, 59, 155, 0.25)',
      },
    },
  },
  plugins: [],
};
