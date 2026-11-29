/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Latar krem hangat: mengurangi silau bagi pembaca disleksia
        cream: {
          DEFAULT: '#FFF8EC',
          soft: '#FFF0D6',
          border: '#EFDDBB',
        },
        charcoal: {
          DEFAULT: '#1F2A44',
          muted: '#4A5468',
          subtle: '#5C6578',
        },
        // Warna utama: biru langit ceria (nama token dipertahankan agar seluruh komponen konsisten)
        teal: {
          brand: '#2563EB',
          hover: '#1D4ED8',
          soft: '#DBE7FF',
          surface: '#EEF4FF',
        },
        // Warna aksen: oranye jeruk hangat
        terracotta: {
          brand: '#C2410C',
          hover: '#9A3412',
          soft: '#FFE2BF',
          surface: '#FFF3E3',
        },
        // Palet ceria tambahan untuk ilustrasi, ikon langkah, dan stiker
        sun: { DEFAULT: '#FDBA4D', soft: '#FFE9BF', deep: '#D9922A' },
        mint: { DEFAULT: '#34A372', soft: '#DCF5E7', deep: '#1F7A52' },
        grape: { DEFAULT: '#7C5CDB', soft: '#ECE6FF', deep: '#5B3FB8' },
        berry: { DEFAULT: '#E0537A', soft: '#FFE3EB', deep: '#B53358' },
        owl: { DEFAULT: '#6B8CE8', belly: '#DCE6FF' },
      },
      fontFamily: {
        sans: ['"Lexend"', '"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        lexend: ['"Lexend"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        dyslexic: ['"OpenDyslexic"', '"Lexend"', '"Comic Sans MS"', 'sans-serif'],
      },
      fontSize: {
        // Ukuran minimum sedikit lebih besar agar nyaman dibaca anak & orang tua
        '2xs': ['0.75rem', { lineHeight: '1.1rem' }],
        xs: ['0.8125rem', { lineHeight: '1.25rem' }],
        sm: ['0.9375rem', { lineHeight: '1.45rem' }],
      },
      borderRadius: {
        md: '0.625rem',
        lg: '0.875rem',
        xl: '1.25rem',
        '2xl': '1.75rem',
        '3xl': '2.25rem',
      },
      boxShadow: {
        chunky: '0 6px 0 0 #EFDDBB',
        'chunky-sm': '0 4px 0 0 #EFDDBB',
        pop: '0 18px 40px -18px rgba(31, 42, 68, 0.35)',
      },
      keyframes: {
        bob: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(0deg)' },
          '25%': { transform: 'rotate(-6deg)' },
          '75%': { transform: 'rotate(6deg)' },
        },
        'pop-in': {
          '0%': { transform: 'scale(0.6) translateY(12px)', opacity: '0' },
          '70%': { transform: 'scale(1.05)', opacity: '1' },
          '100%': { transform: 'scale(1) translateY(0)', opacity: '1' },
        },
        confetti: {
          '0%': { transform: 'translateY(-20px) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translateY(110vh) rotate(720deg)', opacity: '0.9' },
        },
        blink: {
          '0%, 92%, 100%': { transform: 'scaleY(1)' },
          '95%': { transform: 'scaleY(0.1)' },
        },
      },
      animation: {
        bob: 'bob 3s ease-in-out infinite',
        wiggle: 'wiggle 0.6s ease-in-out',
        'pop-in': 'pop-in 0.45s cubic-bezier(.2,.9,.3,1.3) both',
        confetti: 'confetti 2.4s ease-in forwards',
        blink: 'blink 4.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
