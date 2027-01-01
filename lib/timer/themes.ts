export type ThemeId = 'forest' | 'rain' | 'dusk' | 'plain';

export type Theme = {
  id: ThemeId;
  label: string;
  videoSrc?: string;
  webmSrc?: string;
  posterSrc?: string;
};

export const DEFAULT_THEME_ID: ThemeId = 'forest';

export const THEMES: Theme[] = [
  {
    id: 'forest',
    label: 'Forest',
    videoSrc: '/themes/forest.mp4',
    // posterSrc: '/themes/default.png',
  },
  {
    id: 'rain',
    label: 'Rain',
    videoSrc: '/themes/rain.mp4',
    // posterSrc: '/themes/default.png',
  },
  {
    id: 'dusk',
    label: 'Dusk',
    videoSrc: '/themes/dusk.mp4',
    // posterSrc: '/themes/default.png',
  },
  {
    id: 'plain',
    label: 'Plain',
    posterSrc: '/themes/default.png',
  },
];

export function getTheme(id: ThemeId): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES.find((t) => t.id === 'plain')!;
}

