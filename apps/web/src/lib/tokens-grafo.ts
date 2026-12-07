/**
 * Colores del grafo de commits — referencias a tokens del tema (@theme en index.css).
 * Usar en SVG stroke/fill inline; no hardcodear hex en componentes.
 */
export const COLORES_RAMA_GRAFO = [
  'var(--color-primary-fixed)', // Troncal principal — rojo principal (#E23636)
  'var(--color-secondary)', // Azul de apoyo
  'var(--color-ion)', // Morado como acento puntual
  'var(--color-ember)', // Ámbar
  'var(--color-pulse)', // Azul profundo luminoso
  'var(--color-gold)', // Dorado
  'var(--color-magma)', // Carmesí rosado
] as const;

export const COLOR_RAMA_DEFECTO = COLORES_RAMA_GRAFO[0];
