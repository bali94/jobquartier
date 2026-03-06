/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#45ADA8',
        secondary: '#9DE0AD',
        accent: '#E5FCC2',
        neutral: '#547980',
      },
    },
  },
  plugins: [],
}
