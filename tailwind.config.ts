import type { Config } from 'tailwindcss';

export default {
  content: ['./apps/**/*.{ts,tsx,html}'],
  theme: {
    extend: {
      colors: {
        border: 'hsl(18 18% 82% / 0.2)',
        input: 'hsl(20 18% 12%)',
        ring: 'hsl(21 100% 73%)',
        background: 'hsl(20 30% 5%)',
        foreground: 'hsl(32 40% 94%)',
        primary: {
          DEFAULT: 'hsl(24 95% 63%)',
          foreground: 'hsl(20 33% 8%)'
        },
        secondary: {
          DEFAULT: 'hsl(22 25% 16%)',
          foreground: 'hsl(32 40% 94%)'
        },
        muted: {
          DEFAULT: 'hsl(18 18% 12%)',
          foreground: 'hsl(28 18% 70%)'
        },
        accent: {
          DEFAULT: 'hsl(190 78% 55%)',
          foreground: 'hsl(20 33% 8%)'
        },
        card: {
          DEFAULT: 'hsl(20 26% 8% / 0.85)',
          foreground: 'hsl(32 40% 94%)'
        }
      },
      fontFamily: {
        display: ['"Iowan Old Style"', '"Palatino Linotype"', 'serif'],
        body: ['"Segoe UI Variable"', '"Segoe UI"', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        halo: '0 20px 80px rgba(255, 133, 47, 0.16)',
        panel: '0 24px 60px rgba(0, 0, 0, 0.45)'
      },
      backgroundImage: {
        mesh: 'radial-gradient(circle at top left, rgba(255, 136, 61, 0.22), transparent 36%), radial-gradient(circle at 85% 12%, rgba(65, 198, 255, 0.15), transparent 26%), linear-gradient(155deg, rgba(26, 18, 14, 0.96), rgba(10, 8, 8, 0.98))'
      }
    }
  },
  plugins: []
} satisfies Config;
