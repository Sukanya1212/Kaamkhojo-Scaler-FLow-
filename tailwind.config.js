/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#176B45',
          dark: '#125234',
          light: '#1F8557',
        },
        secondary: {
          DEFAULT: '#2E9D69',
          light: '#3CB67C',
          dark: '#248356',
        },
        brandBg: '#F8FAF6',
        brandSurface: '#FFFFFF',
        brandCharcoal: '#202820',
        brandMuted: '#707A72',
        brandAccent: '#D9EFBD',
        brandBorder: '#E5EBE3',
        brandRed: '#DC3545',
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'],
        hindi: ['Noto Sans Devanagari', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'subtle': '0 2px 8px -2px rgba(23, 107, 69, 0.08), 0 1px 4px -1px rgba(0, 0, 0, 0.04)',
        'mic-glow': '0 0 0 8px rgba(46, 157, 105, 0.15), 0 0 0 16px rgba(46, 157, 105, 0.08)',
        'card': '0 1px 3px rgba(0, 0, 0, 0.05), 0 4px 12px rgba(23, 107, 69, 0.04)',
      }
    },
  },
  plugins: [],
}