import {
  Command,
  GitPullRequest,
  History,
  Layers,
  PanelLeft,
  PanelRight,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export type SeccionPrincipal = 'historia' | 'cambios' | 'forjas';

interface BarraSeccionesTrabajoProps {
  seccionActiva: SeccionPrincipal;
  onCambiarSeccion: (seccion: SeccionPrincipal) => void;
  totalCambios: number;
  modoDrawer: boolean;
  izquierdoVisible: boolean;
  derechoVisible: boolean;
  onAlternarIzquierdo: () => void;
  onAlternarDerecho: () => void;
  onAbrirPaleta: () => void;
}

const SECCIONES: { id: SeccionPrincipal; label: string; icon: typeof History }[] = [
  { id: 'historia', label: 'Historia', icon: History },
  { id: 'cambios', label: 'Cambios', icon: Layers },
  { id: 'forjas', label: 'PRs / MRs', icon: GitPullRequest },
];

export function BarraSeccionesTrabajo({
  seccionActiva,
  onCambiarSeccion,
  totalCambios,
  modoDrawer,
  izquierdoVisible,
  derechoVisible,
  onAlternarIzquierdo,
  onAlternarDerecho,
  onAbrirPaleta,
}: BarraSeccionesTrabajoProps) {
  return (
    <div
      data-testid="barra-secciones"
      className="h-9 shrink-0 bg-surface-container-low border-b border-outline-variant px-2.5 sm:px-4 flex items-center justify-between gap-2 select-none min-w-0"
    >
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <button
          type="button"
          data-testid="btn-toggle-ramas"
          onClick={onAlternarIzquierdo}
          aria-expanded={izquierdoVisible}
          aria-controls="panel-ramas-lateral"
          title={
            modoDrawer
              ? izquierdoVisible
                ? 'Cerrar cajón de ramas'
                : 'Abrir cajón de ramas y tags'
              : izquierdoVisible
                ? 'Plegar panel de ramas y tags'
                : 'Mostrar panel de ramas y tags'
          }
          className={cn(
            'inline-flex items-center gap-1.5 px-2 py-1 rounded text-label-md border transition-colors shrink-0 whitespace-nowrap',
            izquierdoVisible
              ? 'bg-surface-container-high border-outline text-on-surface'
              : 'bg-transparent border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50',
          )}
        >
          <PanelLeft className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden />
          <span className="hidden sm:inline">Ramas</span>
        </button>

        <div className="h-4 w-px bg-outline-variant shrink-0" />

        <nav
          role="tablist"
          aria-label="Secciones de trabajo"
          className="flex items-center gap-0.5 min-w-0"
        >
          {SECCIONES.map(({ id, label, icon: Icon }) => {
            const activa = seccionActiva === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                data-testid={`tab-${id}`}
                aria-selected={activa}
                onClick={() => onCambiarSeccion(id)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-label-md transition-colors shrink-0 whitespace-nowrap border',
                  activa
                    ? 'bg-surface-container-high text-primary border-primary/40 font-semibold'
                    : 'bg-transparent text-on-surface-variant border-transparent hover:text-on-surface hover:bg-surface-container-high/40',
                )}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden />
                <span>{label}</span>
                {id === 'cambios' && totalCambios > 0 && (
                  <span className="px-1.5 py-0 rounded-full text-[10px] font-mono font-bold bg-primary/20 text-primary">
                    {totalCambios}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onAbrirPaleta}
          title="Abrir paleta de comandos (Ctrl+K)"
          aria-label="Abrir paleta de comandos"
          className="hidden md:inline-flex items-center gap-1.5 px-2 py-1 rounded border border-outline-variant bg-surface-container text-code-sm text-on-surface-variant hover:text-on-surface hover:border-outline transition-colors shrink-0 whitespace-nowrap"
        >
          <Command className="w-3 h-3 text-primary" aria-hidden />
          <span>Ctrl+K</span>
        </button>

        {seccionActiva === 'historia' && (
          <button
            type="button"
            data-testid="btn-toggle-staging"
            onClick={onAlternarDerecho}
            aria-expanded={derechoVisible}
            aria-controls="panel-staging-lateral"
            title={
              modoDrawer
                ? derechoVisible
                  ? 'Cerrar cajón de staging'
                  : 'Abrir cajón de staging y commit'
                : derechoVisible
                  ? 'Plegar panel de staging y commit'
                  : 'Mostrar panel de staging y commit'
            }
            className={cn(
              'inline-flex items-center gap-1.5 px-2 py-1 rounded text-label-md border transition-colors shrink-0 whitespace-nowrap',
              derechoVisible
                ? 'bg-surface-container-high border-outline text-on-surface'
                : 'bg-transparent border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50',
            )}
          >
            <PanelRight className="w-3.5 h-3.5 text-secondary shrink-0" aria-hidden />
            <span className="hidden sm:inline">Staging</span>
            {totalCambios > 0 && (
              <span className="px-1.5 py-0 rounded-full text-[10px] font-mono font-bold bg-primary/20 text-primary">
                {totalCambios}
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
