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
        accent: {
          DEFAULT: 'rgb(var(--color-accent-rgb) / <alpha-value>)',
          fg: 'rgb(var(--color-accent-fg-rgb) / <alpha-value>)',
        },
        'accent-fg': 'rgb(var(--color-accent-fg-rgb) / <alpha-value>)',
        risk: {
          high: 'rgb(var(--color-risk-high-rgb) / <alpha-value>)',
          medium: 'rgb(var(--color-risk-medium-rgb) / <alpha-value>)',
        },
        line: 'var(--color-line)',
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
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        body: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        'glow-cyan': 'var(--shadow-glow-cyan)',
        'glow-violet': 'var(--shadow-glow-violet)',
        'glow-amber': 'var(--shadow-glow-amber)',
        'glow-high': 'var(--shadow-glow-high)',
        'inner-glow': 'var(--shadow-inner-glow)',
      },
      borderRadius: {
        lg: '12px',
        card: 'var(--radius-card)',
        pill: 'var(--radius-pill)',
      },
      keyframes: {
        // Kept: used by TopBar (animate-pulse-amber)
        'pulse-amber': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgb(var(--color-amber-rgb) / 0.55)' },
          '50%': { boxShadow: '0 0 0 8px rgb(var(--color-amber-rgb) / 0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
        breathe: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        'pulse-amber': 'pulse-amber 2.4s ease-in-out infinite',
        shimmer: 'shimmer 1.6s linear infinite',
        breathe: 'breathe 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};