const colors = require('tailwindcss/colors');

module.exports = {
  content: ['./src/**/*.{html,js,svelte,ts}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        error: colors.red,
        dark: colors.neutral,
        primary: colors.blue,
        secondary: colors.neutral,
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
};
