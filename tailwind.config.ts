import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1565C0',
          50:  '#E3F2FD',
          100: '#BBDEFB',
          200: '#90CAF9',
          300: '#64B5F6',
          400: '#42A5F5',
          500: '#2196F3',
          600: '#1E88E5',
          700: '#1976D2',
          800: '#1565C0',
          900: '#0D47A1',
        },
        accent: {
          DEFAULT: '#FF8F00',
          50:  '#FFF8E1',
          100: '#FFECB3',
          200: '#FFE082',
          300: '#FFD54F',
          400: '#FFCA28',
          500: '#FFC107',
          600: '#FFB300',
          700: '#FFA000',
          800: '#FF8F00',
          900: '#FF6F00',
        },
        practice: {
          from: '#E65100',
          to:   '#FF8F00',
        },
        result: {
          from: '#F57F17',
          to:   '#FFA000',
        },
        topics: {
          from: '#4A148C',
          to:   '#7B1FA2',
        },
        success: '#2E7D32',
        error:   '#C62828',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
      boxShadow: {
        card:   '0 4px 24px rgba(0,0,0,0.08)',
        btn:    '0 4px 12px rgba(0,0,0,0.15)',
        'btn-orange': '0 6px 20px rgba(230,81,0,0.35)',
      },
      animation: {
        'star-fly':     'starFly 1s ease-out forwards',
        'bounce-in':    'bounceIn 0.4s cubic-bezier(0.34,1.56,0.64,1)',
        'shake':        'shake 0.4s ease-in-out',
        'slide-up':     'slideUp 0.35s ease-out',
        'fade-in':      'fadeIn 0.3s ease-out',
        'pulse-glow':   'pulseGlow 1.5s ease-in-out infinite',
        'flame':        'flame 0.8s ease-in-out infinite alternate',
      },
      keyframes: {
        starFly: {
          '0%':   { transform: 'scale(0) translateY(0)',   opacity: '1' },
          '60%':  { transform: 'scale(1.4) translateY(-40px)', opacity: '1' },
          '100%': { transform: 'scale(0.6) translateY(-80px)', opacity: '0' },
        },
        bounceIn: {
          '0%':   { transform: 'scale(0.3)', opacity: '0' },
          '100%': { transform: 'scale(1)',   opacity: '1' },
        },
        shake: {
          '0%,100%': { transform: 'translateX(0)' },
          '20%':     { transform: 'translateX(-10px)' },
          '40%':     { transform: 'translateX(10px)' },
          '60%':     { transform: 'translateX(-6px)' },
          '80%':     { transform: 'translateX(6px)' },
        },
        slideUp: {
          '0%':   { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)',     opacity: '1' },
        },
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        pulseGlow: {
          '0%,100%': { boxShadow: '0 0 0 0 rgba(255,193,7,0.4)' },
          '50%':     { boxShadow: '0 0 0 12px rgba(255,193,7,0)' },
        },
        flame: {
          '0%':   { transform: 'scaleY(1) rotate(-3deg)' },
          '100%': { transform: 'scaleY(1.15) rotate(3deg)' },
        },
      },
    },
  },
  plugins: [],
}
export default config
