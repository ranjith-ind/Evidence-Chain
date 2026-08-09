/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        ec: {
          navy: '#1A3C5C',
          deepNavy: '#071226',
          navySecondary: '#0B1B31',
          teal: '#3E677B',
          tealSlate: '#5E858F',
          light: '#EBF5F9',
          white: '#FFFFFF',
          textDark: '#111827',
          textMuted: '#52606D',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'Consolas', 'monospace'],
      },
      borderRadius: {
        DEFAULT: '8px',
        md: '8px',
        lg: '10px',
        xl: '10px',
      },
      backgroundImage: {
        'ec-gradient': 'linear-gradient(135deg, #5E858F 0%, #1A3C5C 50%, #071226 100%)',
        'ec-hero': 'linear-gradient(135deg, #1A3C5C 0%, #0B1B31 100%)',
        'ec-card': 'linear-gradient(180deg, #0B1B31 0%, #071226 100%)',
      },
    },
  },
  plugins: [],
}
