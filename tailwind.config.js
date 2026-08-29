/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      fontFamily: {
        'poppins-regular': ['Poppins-Regular'],
        'poppins-medium': ['Poppins-Medium'],
        'poppins-semibold': ['Poppins-SemiBold'],
        'poppins-bold': ['Poppins-Bold'],
        'lato-regular': ['Lato-Regular'],
        'lato-bold': ['Lato-Bold'],
        'mono-regular': ['IBMPlexMono-Regular'],
        'mono-medium': ['IBMPlexMono-Medium'],
      },
    },
  },
  plugins: [],
};
