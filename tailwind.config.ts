import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    './src/lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        bunker: {
          bg: '#eef2f6',
          card: '#ffffff',
          surface: '#f8fafc',
          border: '#cbd5e1',
          amber: '#d97706',
          voice: '#10b981',
          danger: '#dc2626',
        },
      },
      animation: {
        'voice-pulse': 'voicePulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        voicePulse: {
          '0%, 100%': {
            boxShadow: '0 0 0 0 rgba(16, 185, 129, 0.65)',
          },
          '50%': {
            boxShadow: '0 0 0 7px rgba(16, 185, 129, 0)',
          },
        },
      },
    },
  },
  plugins: [],
};

export default config;
