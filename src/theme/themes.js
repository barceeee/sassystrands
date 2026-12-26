import { Theme } from './Theme.js'

// Theme variants. Each lists only what differs from its parent; the rest is inherited.

// Product and lookbook screens: a warmer, earthy-stone primary button. One token changes.
export class ShowroomTheme extends Theme {
  static id = 'showroom'
  static tokens = {
    glass: { strong: { bg: 'rgba(92, 80, 66, 0.88)' } },
  }
}

// Deep Obsidian: quiet dark luxury with warm charcoal surfaces, hairline borders, and ivory ink.
export class ObsidianTheme extends Theme {
  static id = 'obsidian'
  static tokens = {
    color: {
      white: '#F3EFEA',
      offWhite: '#161513',
      pearl: '#22201D',
      canvas: '#11100F',
      stone: '#1D1B18',
      stoneDeep: '#2A2723',
      graphite: '#ECE6DC',
      charcoal: '#F7F4EE',

      ink: '#F3EFEA',
      inkSoft: '#DDD6CC',
      muted: '#9D958B',
      onStrong: '#141210',

      tint: 'rgba(255, 255, 255, 0.055)',
      line: 'rgba(255, 255, 255, 0.09)',
      lineStrong: 'rgba(255, 255, 255, 0.16)',
      field: '#171513',
      focus: '#ECE6DC',
      focusRing: 'rgba(236, 230, 220, 0.22)',

      success: '#7FC28F',
      successSoft: '#1E2A21',
      danger: '#E88A7C',
      dangerSoft: '#2E1E1B',
      warning: '#E5B562',
      warningSoft: '#2B2418',
      info: '#8BB8E8',
      infoSoft: '#1B2530',
      accent: '#C0ABDF',
      accentSoft: '#241F2C',
    },
    radius: { sm: '6px', md: '8px', lg: '10px', xl: '14px', pill: '999px' },
    shadow: {
      xs: '0 1px 2px rgba(0, 0, 0, 0.25)',
      sm: '0 1px 3px rgba(0, 0, 0, 0.32)',
      md: '0 8px 28px -8px rgba(0, 0, 0, 0.45)',
      lg: '0 24px 64px -16px rgba(0, 0, 0, 0.65)',
    },
    glass: {
      saturate: '110%',
      highlight: 'inset 0 1px 0 rgba(255, 255, 255, 0.04)',
      surface: {
        bg: '#1B1917',
        bgHover: '#211F1C',
        border: 'rgba(255, 255, 255, 0.09)',
        blur: '12px',
        shadow: '0 1px 2px rgba(0, 0, 0, 0.28)',
        fallback: '#1B1917',
      },
      raised: {
        bg: '#1F1D1A',
        bgHover: '#24221E',
        border: 'rgba(255, 255, 255, 0.12)',
        blur: '18px',
        shadow: '0 24px 64px -16px rgba(0, 0, 0, 0.65)',
        fallback: '#1F1D1A',
      },
      subtle: {
        bg: '#161513',
        bgHover: '#1D1B18',
        border: 'rgba(255, 255, 255, 0.08)',
        blur: '10px',
        shadow: 'none',
        fallback: '#161513',
      },
      control: {
        bg: '#22201D',
        bgHover: '#2B2824',
        border: 'rgba(255, 255, 255, 0.12)',
        blur: '8px',
        shadow: 'none',
        fallback: '#22201D',
      },
      strong: {
        bg: '#ECE6DC',
        bgHover: '#FFFFFF',
        border: 'rgba(255, 255, 255, 0.2)',
        blur: '8px',
        shadow: '0 1px 2px rgba(0, 0, 0, 0.35)',
        fallback: '#ECE6DC',
      },
      selected: {
        bg: '#ECE6DC',
        bgHover: '#FFFFFF',
        border: 'rgba(255, 255, 255, 0.2)',
        blur: '8px',
        shadow: '0 1px 2px rgba(0, 0, 0, 0.35)',
        fallback: '#ECE6DC',
      },
      scrim: { bg: 'rgba(8, 7, 6, 0.68)', blur: '6px', fallback: 'rgba(8, 7, 6, 0.78)' },
    },
  }
}
