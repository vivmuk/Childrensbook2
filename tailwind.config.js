/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        /* ── Imagination Station ──
           The world, in tokens. Ground tones, one cream reading surface,
           one amber accent. Nothing neon. */
        'kq-ink': '#081929',
        'kq-navy': '#0b2031',
        'kq-navy-mid': '#143143',
        'kq-plum': '#102c3d',
        'kq-plum-soft': '#194251',
        'kq-card': '#173448',
        'kq-cream': '#fff3d5',
        'kq-cream-dim': '#E8D6B2',
        'kq-text': '#fff7e7',
        'kq-dim': '#b4cbd2',
        'kq-line': 'rgba(244,242,236,0.14)',
        /* Faint hairline used for panels inside panels. It was referenced by a
           handful of screens while never existing as a Tailwind colour, so
           `border-kq-line-soft` silently drew no border at all. The CSS variable
           of the same name already existed; this is the class catching up. */
        'kq-line-soft': 'rgba(244,242,236,0.07)',

        /* The single accent, used once per screen */
        'kq-amber': '#ffca43',
        'kq-amber-dark': '#db8d25',
        'kq-amber-ink': '#241A12',

        /* Legacy accent names, remapped into the night so any older class
           renders muted rather than neon. */
        'kq-electric': '#ffca43',
        'kq-coral': '#C97A6B',
        'kq-mint': '#6FA894',
        'kq-sky': '#8FA6D8',
        'kq-purple': '#9B7BC4',

        /* Older page colours, kept so untouched screens still compile */
        primary: '#ffca43',
        'background-light': '#fff3d5',
        'background-dark': '#081929',
        'sunny-yellow': '#ffca43',
        coral: '#C97A6B',
        'dark-navy': '#0b2031',
        'soft-cream': '#fff3d5',
        'sky-blue': '#8FA6D8',
      },
      fontFamily: {
        /* Fraunces for anything read, Inter for anything operated. */
        display: ['var(--font-fraunces)', 'Fraunces', 'Georgia', 'serif'],
        body: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
        ui: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
      },
      /* Rounded rectangles, not pills. */
      borderRadius: {
        DEFAULT: '0.625rem',
        md: '0.75rem',
        lg: '0.875rem',
        xl: '1.375rem',
        '2xl': '1.75rem',
        full: '9999px',
      },
      maxWidth: {
        content: '1120px',
      },
    },
  },
  plugins: [],
}
