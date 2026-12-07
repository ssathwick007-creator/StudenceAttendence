/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
        },
        surface: {
          bg: '#f0f9ff',
          card: '#ffffff',
          subtle: '#f8fafc',
          border: '#bae6fd',
        },
        status: {
          present: '#059669',
          late: '#d97706',
          absent: '#dc2626',
          noclass: '#64748b',
        }
      }
    },
  },
  plugins: [],
}
