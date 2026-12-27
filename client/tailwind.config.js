/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--canvas)',
        'canvas-deep': 'var(--canvas-deep)',
        surface: 'var(--surface)',
        'surface-sunken': 'var(--surface-sunken)',
        ink: 'var(--ink)',
        'ink-soft': 'var(--ink-soft)',
        muted: 'var(--muted)',
        line: 'var(--line)',
        accent: 'var(--accent)',
        'accent-strong': 'var(--accent-strong)',
        'accent-tint': 'var(--accent-tint)',
        sand: 'var(--sand)',
        clay: 'var(--clay)',
        'clay-tint': 'var(--clay-tint)',
        overlay: 'var(--overlay)',
      },
      fontFamily: {
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(18,18,18,.04), 0 8px 24px -16px rgba(18,18,18,.16)',
      },
      borderRadius: {
        card: '28px',
        tile: '20px',
        input: '14px',
      },
    },
  },
  plugins: [],
}
