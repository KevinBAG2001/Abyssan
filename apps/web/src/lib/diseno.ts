import { cn } from './utils';

/**
 * Clases reutilizables del sistema visual oscuro «Batman dark» (Abyssan).
 *
 * Guía rápida de botones:
 * - `btnPrimario`   → CTA principal (Push, Confirmar commit, Guardar, Abrir sesión) — Rojo principal
 * - `btnSecundario` → Acciones secundarias (Fetch, Pull, Comparar) — Superficie elevada + acento azul
 * - `btnGhost`      → Acciones de apoyo con borde azul (#2B59C3)
 * - `btnDestructivo`→ Reset hard, abortar merge, descartar — Rojo destructivo contorneado
 * - `btnIcono`      → Toolbar del header (consola, deshacer, refresh)
 *
 * Superficies: `panel` / `panelInset` para bloques con borde.
 * Tipografía: `labelCaps` para secciones (RAMAS, STAGING, etc.).
 */
export const ui = {
  app: 'flex flex-col h-full w-full min-h-0 min-w-0 bg-surface-container-lowest text-on-surface overflow-hidden font-mono',
  chrome: 'bg-surface-container-low border-b border-outline-variant shrink-0',
  panel: 'bg-surface-container-low border-outline-variant',
  panelInset: 'bg-surface-container border border-outline-variant rounded',
  hairline: 'bg-outline-variant',
  labelCaps: 'text-label-caps text-on-surface-variant uppercase tracking-widest',
  input:
    'w-full bg-surface-container-lowest border border-outline-variant focus:border-primary-fixed px-3 py-1.5 text-body-md text-on-surface outline-none transition-colors placeholder:text-on-surface-variant/55 rounded focus-visible:ring-1 focus-visible:ring-primary-fixed/50 disabled:opacity-45 disabled:cursor-not-allowed',
  inputUnderline:
    'w-full bg-surface-container-lowest border-b border-outline-variant focus:border-primary-fixed px-2 py-1.5 text-body-md text-on-surface outline-none transition-colors placeholder:text-on-surface-variant/55 focus-visible:ring-1 focus-visible:ring-primary-fixed/50 disabled:opacity-45 disabled:cursor-not-allowed',
  btnPrimario:
    'inline-flex items-center justify-center gap-1.5 px-4 py-1.5 bg-primary-fixed-dim hover:bg-primary-container hover:border-primary-fixed hover:glow-primary active:brightness-95 text-on-primary-container border border-primary-fixed/80 font-medium text-label-md rounded transition-all glow-primary-sm disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-primary-fixed-dim focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-fixed focus-visible:ring-offset-1 focus-visible:ring-offset-background',
  btnSecundario:
    'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-surface-container-high hover:bg-surface-container-highest hover:border-secondary-container/70 text-on-surface font-medium text-label-md rounded border border-outline-variant transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary',
  btnGhost:
    'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-transparent border border-secondary-container text-secondary hover:bg-secondary-container/20 hover:border-secondary font-medium text-label-md rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary',
  btnDestructivo:
    'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-error-container/55 border border-error/70 text-error hover:bg-error-container/85 font-medium text-label-md rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error/70',
  btnIcono:
    'p-1.5 bg-surface-container-high hover:bg-surface-container-highest hover:border-outline text-on-surface-variant hover:text-on-surface rounded border border-outline-variant transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-fixed',
  modal:
    'w-full max-w-lg rounded-lg border border-outline-variant bg-surface-container-low shadow-2xl overflow-hidden',
  modalOverlay: 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/75 backdrop-blur-sm',
  ramaActiva:
    'bg-surface-container-high text-on-surface border-l-2 border-primary-fixed font-semibold',
  chipRama:
    'inline-flex items-center gap-1 px-2 py-0.5 bg-surface-container-high rounded text-code-sm text-on-surface border border-outline-variant',
  hoverBorde:
    'hover:border-outline',
} as const;

export function cnUi(...parts: Array<string | false | null | undefined>) {
  return cn(...parts);
}
