/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Core Palette based on User Image
        primary: '#8E44AD',
        secondary: '#D2143A',
        tertiary: '#FBBF24',
        neutral: '#0A0A0A',

        // M3 mapped to Core Palette for compatibility
        background: '#0A0A0A',
        surface: '#0A0A0A',
        'surface-dim': '#080808',
        'surface-bright': '#1a1a1a',
        'surface-container-lowest': '#050505',
        'surface-container-low': '#0e0e0e',
        'surface-container': '#141414',
        'surface-container-high': '#1a1a1a',
        'surface-container-highest': '#202020',
        
        'on-surface': '#F4F4F5',
        'on-surface-variant': '#A1A1AA',
        'inverse-surface': '#F4F4F5',
        'inverse-on-surface': '#18181B',
        
        outline: '#52525B',
        'outline-variant': '#3F3F46',
        
        'surface-tint': '#8E44AD',
        
        'on-primary': '#FFFFFF',
        'primary-container': '#6B2B85',
        'on-primary-container': '#E8D4F0',
        'inverse-primary': '#B57EDC',
        
        'on-secondary': '#FFFFFF',
        'secondary-container': '#9A0E2A',
        'on-secondary-container': '#F8C8D2',
        
        'on-tertiary': '#422006',
        'tertiary-container': '#D97706',
        'on-tertiary-container': '#FEF3C7',
      },
      fontFamily: {
        'headline': ['"Plus Jakarta Sans"', 'sans-serif'],
        'display': ['"Plus Jakarta Sans"', 'sans-serif'],
        'body': ['"Plus Jakarta Sans"', 'sans-serif'],
        'label': ['"Plus Jakarta Sans"', 'sans-serif'],
      },
      boxShadow: {
        'glass': '0 20px 40px -10px rgba(0, 0, 0, 0.5)',
        'glow': '0 0 20px rgba(142, 68, 173, 0.2)',
        'glow-secondary': '0 0 20px rgba(210, 20, 58, 0.2)',
        'glow-tertiary': '0 0 20px rgba(251, 191, 36, 0.2)',
      },
      spacing: {
        'base': '8px',
        'container-desktop': '64px',
        'container-mobile': '20px',
        'sidebar-width': '280px',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'fade-in-up': 'fade-in-up 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      }
    },
  },
  plugins: [],
}
