/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-alt': 'var(--surface-alt)',
        fg: 'var(--fg)',
        fg2: 'var(--fg2)',
        fg3: 'var(--fg3)',
        border: 'var(--border)',
        primary: 'var(--primary)',
        green: 'var(--green)',
        'green-bg': 'var(--green-bg)',
        red: 'var(--red)',
        'red-bg': 'var(--red-bg)',
        amber: 'var(--amber)',
        'amber-bg': 'var(--amber-bg)',
        blue: 'var(--blue)',
        'blue-bg': 'var(--blue-bg)',
        orange: 'var(--orange)',
        'orange-bg': 'var(--orange-bg)',
      },
      borderRadius: {
        lg: 'var(--r)',
        md: 'calc(var(--r) - 2px)',
        sm: 'calc(var(--r) - 4px)',
      },
      boxShadow: {
        DEFAULT: 'var(--shadow)',
        md: 'var(--shadow-md)',
      }
    },
  },
  plugins: [],
}
