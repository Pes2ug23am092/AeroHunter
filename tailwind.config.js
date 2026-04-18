/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        aero: {
          ink: '#020617',
          sky: '#082f49',
          panel: '#0f172a',
          accent: '#f59e0b',
          mist: '#cffafe',
        },
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(245, 158, 11, 0.2), 0 16px 50px rgba(8, 47, 73, 0.45)',
      },
      backgroundImage: {
        grid: 'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};
