/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Scoped, not global: dark: variants only apply inside an ancestor carrying the "dark" class.
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // MaizeQTLdb: "wheat" is the neutral scale the shared pages are written against, and
        // "green" the single accent. Both carry this site's own colours.
        wheat: {
          50: '#ffffff',
          100: '#f9f8f6',
          200: '#eeebe3',
          300: '#dfd7c7',
          400: '#c0ae89',
          500: '#9f844e',
          600: '#776033',
          700: '#574623',
          800: '#372c15',
          900: '#211a0c',
        },
        green: {
          50: '#fdf8e7',
          100: '#faedc2',
          200: '#f3db8c',
          300: '#e8c24f',
          400: '#d9a520',
          500: '#b98310',
          600: '#95660f',
          700: '#744f12',
          800: '#5c3f13',
          900: '#331f06',
          950: '#331f06',
        },
        ink: {
          700: '#5f5748',
          800: '#453f34',
          900: '#2b271f',
        },
      },
      fontFamily: {
        sans: ['"Outfit"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Archivo"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: { card: '0.5rem' },
    },
  },
  plugins: [],
}
