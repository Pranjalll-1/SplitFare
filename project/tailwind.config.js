/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: {
          50:  '#F5F2EC',
          100: '#EDE8DF',
          200: '#E3DDD2',   // page bg
          300: '#D8D2C5',   // card bg
          400: '#CCC4B5',   // card hover / border
          500: '#B8AE9D',   // muted borders
          600: '#9E9284',   // disabled text
        },
        ink: {
          900: '#0F0D0B',   // primary text (near-black warm)
          700: '#3A3530',   // secondary text
          500: '#6B6159',   // muted text
          300: '#9E9284',   // placeholder
        },
        accent: {
          DEFAULT: '#1C1814', // near-black warm: buttons / links
          hover:   '#2E2821',
          muted:   '#3C342C',
        },
        success: '#3D6B41',
        danger:  '#8B2020',
        warn:    '#7A5A1E',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in':   'fadeIn 0.4s ease-out',
        'slide-up':  'slideUp 0.4s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn:  { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(16px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [],
}
