/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        // GridSense design tokens
        canvas: '#F5F4EF',
        charcoal: {
          DEFAULT: '#1C1C1A',
          600: '#3D3D39',
          500: '#5A5A55',
          400: '#7A7A73',
          300: '#9A9A93',
          200: '#C5C5BC',
          100: '#E8E8E2',
        },
        forest: {
          DEFAULT: '#2B4D3A',
          dark: '#1E3628',
          light: '#3D6B52',
          muted: '#4A6B55',
          pale: '#E8F0EB',
        },
        amber: {
          spot: '#D4844A',
          light: '#F5C49A',
        },
        surface: '#FAFAF7',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Georgia', 'Times New Roman', 'serif'],
      },
      fontSize: {
        'stat': ['3rem', { lineHeight: '1', fontWeight: '700' }],
        'stat-sm': ['2.25rem', { lineHeight: '1', fontWeight: '700' }],
      },
      spacing: {
        'section': '5rem',
      },
      borderColor: {
        DEFAULT: '#E8E8E2',
      },
    },
  },
  plugins: [],
}
