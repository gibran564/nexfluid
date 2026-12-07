/**
 * Iconografía Nex: retícula de 24 px, trazo de 1.5 px, extremos redondos,
 * `currentColor`. Datos puros (sin framework): cualquier adaptador los pinta.
 *
 * Nextudio no usa una biblioteca de iconos; dibuja SVG en línea con estas
 * mismas reglas. Este conjunto es deliberadamente pequeño: un icono entra
 * cuando un componente lo necesita.
 */
export const ICONS = {
  'arrow-right': ['M5 12h14', 'M13 6l6 6-6 6'],
  'arrow-left': ['M19 12H5', 'M11 6l-6 6 6 6'],
  'chevron-right': ['M9 6l6 6-6 6'],
  'chevron-down': ['M6 9l6 6 6-6'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  copy: ['M9 9h10v10H9z', 'M5 15V5h10'],
  search: ['M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z', 'M15.5 15.5L20 20'],
  menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
  external: ['M14 5h5v5', 'M19 5l-8 8', 'M17 14v5H5V7h5'],
  /** Volver a cargar. */
  reload: ['M19.5 12a7.5 7.5 0 1 1-2.2-5.3', 'M19.5 4.5v4h-4'],
  /** Ampliar / reducir una superficie. */
  expand: ['M14 4h6v6', 'M10 20H4v-6', 'M20 4l-6.5 6.5', 'M4 20l6.5-6.5'],
  shrink: ['M20 10h-6V4', 'M4 14h6v6', 'M14 10l6.5-6.5', 'M10 14l-6.5 6.5'],
  /** Una superficie web. */
  globe: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M3.5 12h17', 'M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z'],
  file: ['M6 3h8l4 4v14H6z', 'M14 3v4h4'],
  folder: ['M3 6.5h6.5l2 2H21V19H3z'],
  code: ['M8.5 8L4.5 12l4 4', 'M15.5 8l4 4-4 4', 'M13.5 5.5l-3 13'],
  eye: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z', 'M12 14.75a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5z'],
  settings: ['M4 7h10', 'M18 7h2', 'M4 17h2', 'M10 17h10', 'M16 4.5v5', 'M8 14.5v5'],
  sun: ['M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M12 2.5v2', 'M12 19.5v2', 'M2.5 12h2', 'M19.5 12h2', 'M5.3 5.3l1.4 1.4', 'M17.3 17.3l1.4 1.4', 'M5.3 18.7l1.4-1.4', 'M17.3 6.7l1.4-1.4'],
  moon: ['M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z'],
  play: ['M7 5l12 7-12 7z'],
  inspector: ['M4 4h16v16H4z', 'M14.5 4v16'],
  sidebar: ['M4 4h16v16H4z', 'M9.5 4v16'],
  grid: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'],
  dot: ['M12 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v5', 'M12 7.5v.5'],
  alert: ['M12 3.5L21.5 20h-19z', 'M12 10v4.5', 'M12 17v.5'],
  drop: ['M12 3.5C9 8 6.5 10.8 6.5 14a5.5 5.5 0 0 0 11 0c0-3.2-2.5-6-5.5-10.5z'],
  /** Asa de reordenamiento: seis puntos. */
  grip: ['M9 7a1 1 0 1 0 0-2 1 1 0 0 0 0 2z', 'M15 7a1 1 0 1 0 0-2 1 1 0 0 0 0 2z', 'M9 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z', 'M15 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z', 'M9 19a1 1 0 1 0 0-2 1 1 0 0 0 0 2z', 'M15 19a1 1 0 1 0 0-2 1 1 0 0 0 0 2z'],
  /** Más acciones. */
  more: ['M6 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z', 'M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z', 'M18 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z'],
  // Destinos de navegación de una aplicación (riel lateral, cajón móvil).
  home: ['M4 11l8-6.5 8 6.5', 'M6 9.5V19.5h12V9.5'],
  academic: ['M12 5L3 9.5l9 4.5 9-4.5z', 'M7 11.5v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-4', 'M21 9.5v5'],
  compass: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M15.5 8.5l-2 5-5 2 2-5z'],
  chart: ['M4 20h16', 'M7 16.5v-5', 'M12 16.5V6', 'M17 16.5v-8'],
  bell: ['M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z', 'M10 20.5a2 2 0 0 0 4 0'],
  shield: ['M12 3.5l7 2.5v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z', 'M9 12l2 2 4-4'],
  user: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M5 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5'],
  /**
   * Generar con IA: una chispa fluida, su burbuja y una partícula, en ese orden.
   * Son trazos separados para animarlos por separado (`data-nx-live` en
   * `@nexfluid/components`); la chispa respira hacia `ICON_POSES['ai-generate']`.
   */
  'ai-generate': [
    'M7.7 11.92C9.5 9.93 8.39 5.87 9.59 5.81C10.79 5.75 10.09 9.9 12.08 11.7C14.07 13.5 17.13 12.44 17.19 13.64C17.25 14.84 14.1 14.09 12.3 16.08C10.5 18.07 11.59 21.73 10.39 21.79C9.19 21.85 9.91 18.1 7.92 16.3C5.93 14.5 3.27 15.54 3.21 14.34C3.15 13.14 5.9 13.91 7.7 11.92z',
    'M18.6 7.15a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5z',
    'M20.25 10.75h0',
  ],
  // Solo en la rama de la caja (jesjack/feat/caja-v3): controles del reproductor de grabaciones.
  // Texto dibujado con trazos en la retícula (cifras de 9 px de alto): se leen desde 24 px.
  'plus-10s': ['M5.38 10.1v4.6', 'M3.08 12.4h4.6', 'M8.72 9.4L10.93 7.5v9', 'M14.28 7.5C13.08 7.5 12.28 9.5 12.28 12S13.08 16.5 14.28 16.5s2 -2 2 -4.5S15.48 7.5 14.28 7.5z', 'M20.62 11.6c-0.3 -0.4 -0.8 -0.7 -1.4 -0.7C18.43 10.9 17.82 11.4 17.82 12.1c0 1.6 2.8 1 2.8 2.7C20.62 15.9 19.93 16.5 19.02 16.5 18.43 16.5 17.93 16.2 17.62 15.8'],
  'minus-10s': ['M3.88 12.4h3', 'M8.22 9.4L10.43 7.5v9', 'M13.78 7.5C12.58 7.5 11.78 9.5 11.78 12S12.58 16.5 13.78 16.5s2 -2 2 -4.5S14.98 7.5 13.78 7.5z', 'M20.12 11.6c-0.3 -0.4 -0.8 -0.7 -1.4 -0.7C17.93 10.9 17.32 11.4 17.32 12.1c0 1.6 2.8 1 2.8 2.7C20.12 15.9 19.43 16.5 18.52 16.5 17.93 16.5 17.43 16.2 17.12 15.8'],
  'speed-0-5': ['M3.93 11.5l3 4.2', 'M6.93 11.5L3.93 15.7', 'M10.28 7.5C9.08 7.5 8.28 9.5 8.28 12S9.08 16.5 10.28 16.5s2 -2 2 -4.5S11.48 7.5 10.28 7.5z', 'M14.18 15.9v0.6', 'M20.07 7.5H16.68L16.27 11.5c0.4 -0.4 1.1 -0.6 1.7 -0.6 1.3 0 2.1 1.1 2.1 2.8C20.07 15.4 19.07 16.5 17.77 16.5c-0.7 0 -1.3 -0.3 -1.7 -0.8'],
  'speed-1': ['M8.72 11.5l3 4.2', 'M11.72 11.5L8.72 15.7', 'M13.07 9.4L15.27 7.5v9'],
  'speed-1-25': ['M2.15 11.5l3 4.2', 'M5.15 11.5L2.15 15.7', 'M6.5 9.4L8.7 7.5v9', 'M10.6 15.9v0.6', 'M12.5 9.6a2 2 0 0 1 4 0c0 1.7 -1.5 3.3 -4 6.9h4', 'M21.85 7.5H18.45L18.05 11.5c0.4 -0.4 1.1 -0.6 1.7 -0.6 1.3 0 2.1 1.1 2.1 2.8C21.85 15.4 20.85 16.5 19.55 16.5c-0.7 0 -1.3 -0.3 -1.7 -0.8'],
  'speed-1-5': ['M4.82 11.5l3 4.2', 'M7.82 11.5L4.82 15.7', 'M9.17 9.4L11.38 7.5v9', 'M13.28 15.9v0.6', 'M19.18 7.5H15.78L15.38 11.5c0.4 -0.4 1.1 -0.6 1.7 -0.6 1.3 0 2.1 1.1 2.1 2.8C19.18 15.4 18.18 16.5 16.88 16.5c-0.7 0 -1.3 -0.3 -1.7 -0.8'],
  'speed-1-75': ['M2.15 11.5l3 4.2', 'M5.15 11.5L2.15 15.7', 'M6.5 9.4L8.7 7.5v9', 'M10.6 15.9v0.6', 'M12.5 7.5h4L13.9 16.5', 'M21.85 7.5H18.45L18.05 11.5c0.4 -0.4 1.1 -0.6 1.7 -0.6 1.3 0 2.1 1.1 2.1 2.8C21.85 15.4 20.85 16.5 19.55 16.5c-0.7 0 -1.3 -0.3 -1.7 -0.8'],
  'speed-2': ['M7.83 11.5l3 4.2', 'M10.82 11.5L7.83 15.7', 'M12.18 9.6a2 2 0 0 1 4 0c0 1.7 -1.5 3.3 -4 6.9h4'],
  'bracket-left': ['M14.5 4.5H10v15h4.5'],
  'bracket-right': ['M9.5 4.5H14v15H9.5'],
  'last-30s': ['M3.38 7.5h4L5.08 11c1.5 -0.1 2.3 1 2.3 2.6 0 1.8 -1.1 2.9 -2.4 2.9 -0.8 0 -1.3 -0.3 -1.7 -0.8', 'M10.72 7.5C9.53 7.5 8.72 9.5 8.72 12S9.53 16.5 10.72 16.5s2 -2 2 -4.5S11.93 7.5 10.72 7.5z', 'M17.07 11.6c-0.3 -0.4 -0.8 -0.7 -1.4 -0.7C14.88 10.9 14.27 11.4 14.27 12.1c0 1.6 2.8 1 2.8 2.7C17.07 15.9 16.38 16.5 15.47 16.5 14.88 16.5 14.38 16.2 14.07 15.8', 'M18.42 6.3h2.2v11.4H18.42'],
} as const satisfies Record<string, readonly string[]>;

export type IconName = keyof typeof ICONS;
export const ICON_NAMES = Object.keys(ICONS) as IconName[];

/**
 * Otras poses del primer trazo de un icono, con los mismos comandos que el de
 * reposo: así `d` se interpola sin saltos. La hoja de `@nexfluid/components`
 * las copia en sus `@keyframes` y sus pruebas comprueban que coinciden.
 */
export const ICON_POSES = {
  'ai-generate': {
    breath: 'M7.33 11.58C9.13 9.59 8.18 6.58 9.63 6.51C11.07 6.44 10.42 9.53 12.42 11.33C14.41 13.13 16.52 12.22 16.59 13.67C16.66 15.12 14.47 14.42 12.67 16.42C10.87 18.41 11.8 21.02 10.35 21.09C8.91 21.16 9.58 18.47 7.58 16.67C5.59 14.87 3.88 15.76 3.81 14.31C3.74 12.86 5.53 13.58 7.33 11.58z',
  },
} as const satisfies Partial<Record<IconName, Record<string, string>>>;
