import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'brand-primary': '#1f8f63',
        'brand-secondary': '#3f6fb0',
        'brand-accent': '#c98a2e',
        'brand-purple': '#7d5ba6',
      },
    },
  },
  plugins: [],
}
export default config
