/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#eef9f3',
          100: '#d5f0e2',
          200: '#aee0c7',
          300: '#7fcaaa',
          400: '#4daf89',
          500: '#2d9469',
          600: '#1f7554',
          700: '#1a5d43',
          800: '#174a36',
          900: '#143d2d',
        },
        gold: {
          400: '#f5c842',
          500: '#e6b800',
          600: '#c9a200',
        }
      }
    },
  },
  plugins: [],
}
