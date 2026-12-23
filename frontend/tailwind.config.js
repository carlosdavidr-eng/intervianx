/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/componentes/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Exo"', 'var(--font-sans)', 'Arial', 'sans-serif'],
        heading: ['"Exo"', 'var(--font-heading)', 'Arial', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        intervia: {
          azulEscuro: '#283583',
          vermelho: '#E40521',
          azul: '#0086CD',
          azulClaro: '#88D1F5',
          cinzaEscuro: '#4A4A49',
          cinzaClaro: '#BDBCBC',
          branco: '#FFFFFF',
        },
        primary: {
          50: '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
          950: '#1e1b4b',
        },
        cyan: {
          400: '#22d3ee',
          500: '#06b6d4',
          600: '#0891b2',
        },
        aurora: {
          violet: '#a855f7',
          pink: '#ec4899',
          cyan: '#06b6d4',
          emerald: '#10b981',
        },
        surface: {
          0: '#09090B',
          canvas: '#09090B',
          subtle: '#111114',
          elevated: '#18181B',
          50: '#18181B',
          100: '#27272A',
          200: '#3F3F46',
          300: '#52525B',
        },
        ink: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#94a3b8',
          400: '#64748b',
          500: '#475569',
          600: '#334155',
          700: '#1e293b',
          800: '#0f172a',
          900: '#070a13',
          950: '#030712',
        },
        brand: {
          DEFAULT: '#283583',
          soft: '#88D1F5',
          cta: '#E40521',
        },
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        'glow-primary': '0 0 40px -10px rgba(99, 102, 241, 0.48)',
        'glow-cyan': '0 0 40px -10px rgba(6, 182, 212, 0.45)',
        'glow-emerald': '0 0 40px -10px rgba(16, 185, 129, 0.4)',
        'glow-aurora': '0 0 55px -10px rgba(168, 85, 247, 0.38)',
        'glass': '0 10px 36px -4px rgba(0, 0, 0, 0.45), inset 0 1px 0 0 rgba(255, 255, 255, 0.08)',
        'glass-hover': '0 18px 44px -6px rgba(99, 102, 241, 0.28), inset 0 1px 0 0 rgba(255, 255, 255, 0.18)',
      },
      transitionTimingFunction: {
        'soft': 'cubic-bezier(.16,1,.3,1)',
      },
      keyframes: {
        'shimmer': {
          '100%': { transform: 'translateX(100%)' },
        },
        'pulse-slow': {
          '0%, 100%': { opacity: '0.4', transform: 'scale(1)' },
          '50%': { opacity: '0.8', transform: 'scale(1.05)' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'marquee': {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        'shimmer': 'shimmer 2.5s infinite',
        'pulse-slow': 'pulse-slow 8s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
        'marquee': 'marquee 34s linear infinite',
      },
    },
  },
  plugins: [],
};
