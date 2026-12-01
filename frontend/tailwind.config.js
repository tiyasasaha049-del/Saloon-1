/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gold: {
          50: '#fbf9f0',
          100: '#f6f1dd',
          200: '#ecdfb8',
          300: '#dfc68b',
          400: '#d4af37',
          500: '#b89224',
          600: '#9b741b',
          700: '#775417',
          800: '#644419',
          900: '#55391a',
        },
        charcoal: {
          50: '#f6f6f7',
          100: '#e1e3e5',
          200: '#c3c7cb',
          300: '#9fa5ac',
          400: '#6b7280',
          500: '#4b5563',
          600: '#374151',
          700: '#1f2937',
          800: '#151922',
          900: '#0e1117',
          950: '#080a0e',
        },
        sand: {
          50: '#faf8f5',
          100: '#f4efe8',
          200: '#e8ded2',
          300: '#d7c5b2',
          400: '#c2a88e',
          500: '#ab8b70',
        }
      },
      fontFamily: {
        serif: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
