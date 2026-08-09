/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        gf: {
          bg: '#111315',
          surface: '#181B1E',
          glass: 'rgba(24, 27, 30, 0.60)',
          border: '#30353A',
          text: '#F7F7F5',
          muted: '#9CA1A5',
          accent: '#D5D9DC',
          success: '#49C995',
          warning: '#E4B94E',
          danger: '#E96B7A',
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
    },
  },
  plugins: [],
}
