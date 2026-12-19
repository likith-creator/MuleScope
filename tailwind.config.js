/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        base: 'rgb(var(--color-base-rgb) / <alpha-value>)',
        cyan: 'rgb(var(--color-cyan-rgb) / <alpha-value>)',
        violet: 'rgb(var(--color-violet-rgb) / <alpha-value>)',
        amber: 'rgb(var(--color-amber-rgb) / <alpha-value>)',
        'risk-high': 'rgb(var(--color-risk-high-rgb) / <alpha-value>)',
        surface: {
          DEFAULT: 'rgb(var(--color-surface-rgb) / <alpha-value>)',
          raised: 'rgb(var(--color-surface-raised-rgb) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--color-ink-rgb) / <alpha-value>)',
          muted: 'rgb(var(--color-ink-muted-rgb) / <alpha-value>)',
        },
      },
      fontFamily: {
        heading: ['"Space Grotesk"', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        'glow-cyan': 'var(--shadow-glow-cyan)',
        'glow-violet': 'var(--shadow-glow-violet)',
        'glow-amber': 'var(--shadow-glow-amber)',
        'glow-high': 'var(--shadow-glow-high)',
        'inner-glow': 'var(--shadow-inner-glow)',
      },
      borderRadius: {
        card: 'var(--radius-card)',
        pill: 'var(--radius-pill)',
      },
      keyframes: {
        'pulse-amber': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgb(var(--color-amber-rgb) / 0.55)' },
          '50%': { boxShadow: '0 0 0 8px rgb(var(--color-amber-rgb) / 0)' },
        },
        'aurora-drift': {
          '0%': { transform: 'translate3d(-4%, -2%, 0) scale(1)' },
          '50%': { transform: 'translate3d(6%, 4%, 0) scale(1.08)' },
          '100%': { transform: 'translate3d(-2%, 6%, 0) scale(0.96)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
      },
      animation: {
        'pulse-amber': 'pulse-amber 2.4s ease-in-out infinite',
        'aurora-drift': 'aurora-drift 34s ease-in-out infinite alternate',
        shimmer: 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
};
