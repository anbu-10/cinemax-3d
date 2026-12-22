/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        cinema: {
          bg: '#06050d',
          surface: '#0d0b1a',
          elevated: '#141129',
          border: 'rgba(168, 85, 247, 0.22)',
          purple: '#a855f7',
          violet: '#7c3aed',
          blue: '#3b82f6',
          cyan: '#22d3ee',
          pink: '#ec4899',
          orange: '#f97316',
        },
      },
      backgroundImage: {
        'cinemax-gradient': 'linear-gradient(135deg, #a855f7 0%, #ec4899 45%, #f97316 100%)',
        'cinemax-cool': 'linear-gradient(135deg, #3b82f6 0%, #7c3aed 55%, #ec4899 100%)',
        'cinemax-glow': 'radial-gradient(circle at 50% 50%, rgba(168,85,247,0.28), transparent 65%)',
      },
      boxShadow: {
        'glow-purple': '0 0 28px rgba(168, 85, 247, 0.35)',
        'glow-pink': '0 0 28px rgba(236, 72, 153, 0.35)',
        'glow-blue': '0 0 28px rgba(59, 130, 246, 0.35)',
        'glow-orange': '0 0 28px rgba(249, 115, 22, 0.32)',
        neu: '8px 8px 20px rgba(0,0,0,0.55), -6px -6px 16px rgba(139,92,246,0.06)',
        'neu-inset': 'inset 4px 4px 10px rgba(0,0,0,0.6), inset -3px -3px 8px rgba(139,92,246,0.08)',
      },
      animation: {
        'float-slow': 'float 7s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 3.2s ease-in-out infinite',
        shimmer: 'shimmer 2.2s linear infinite',
        'gradient-shift': 'gradientShift 12s ease infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        gradientShift: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
    },
  },
  plugins: [],
};
