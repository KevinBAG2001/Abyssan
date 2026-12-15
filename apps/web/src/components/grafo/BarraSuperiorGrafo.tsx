import React, { useMemo } from 'react';
import { Search, X, GitBranch, ChevronDown, Minus, ArrowDownUp, Plus } from 'lucide-react';
import { GrupoChipsRamas, type ItemChipRama } from '../ui/chip-rama';
import { ui } from '../../lib/diseno';
import { cn } from '../../lib/utils';

type Densidad = 'compacta' | 'normal' | 'amplia';

interface BarraSuperiorGrafoProps {
  searchTerm: string;
  onSearchChange: (v: string) => void;
  hashesCoincidentes: Set<string> | null;
  totalCommits: number;
  filtroAbierto: boolean;
  onToggleFiltro: () => void;
  densidad: Densidad;
  onCambiarDensidad: (d: Densidad) => void;
  ramasVisibles: string[];
}

export const BarraSuperiorGrafo: React.FC<BarraSuperiorGrafoProps> = ({
  searchTerm,
  onSearchChange,
  hashesCoincidentes,
  totalCommits,
  filtroAbierto,
  onToggleFiltro,
  densidad,
  onCambiarDensidad,
  ramasVisibles,
}) => {
  const chips = useMemo<ItemChipRama[]>(
    () => ramasVisibles.map((nombre) => ({ nombre, tipo: 'rama' })),
    [ramasVisibles],
  );

  return (
    <div
      data-testid="barra-superior-grafo"
      className="min-h-10 bg-surface-container-low border-b border-outline-variant px-3 sm:px-4 py-1.5 flex items-center justify-between select-none shrink-0 gap-2 sm:gap-3 min-w-0"
    >
      <div className="flex items-center gap-2 min-w-0 shrink">
        <GitBranch className="w-4 h-4 text-primary-fixed shrink-0" aria-hidden />
        <span className={cn(ui.labelCaps, 'whitespace-nowrap shrink-0')}>
          <span className="hidden @[620px]:inline">Grafo de commits</span>
          <span className="@[620px]:hidden">Grafo</span>
        </span>
        {chips.length > 0 && (
          <div className="hidden @[840px]:flex items-center min-w-0">
            <GrupoChipsRamas items={chips} maxVisibles={2} maxCaracteres={16} />
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 justify-end min-w-0 shrink-0">
        <div className="relative w-32 sm:w-44 @[960px]:w-56 shrink">
          <label htmlFor="busqueda-commits" className="sr-only">
            Buscar commits
          </label>
          <Search
            className="w-3.5 h-3.5 text-on-surface-variant absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden
          />
          <input
            id="busqueda-commits"
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar commits…"
            className="w-full bg-surface-container-high border border-outline-variant rounded pl-8 pr-7 py-1 text-code-sm text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:border-primary min-w-0 font-mono"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
              aria-label="Limpiar búsqueda"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <span className="text-code-sm text-on-surface-variant font-mono shrink-0 whitespace-nowrap hidden @[520px]:inline">
          {hashesCoincidentes ? `${hashesCoincidentes.size}/` : ''}
          {totalCommits}
        </span>

        <button
          type="button"
          onClick={onToggleFiltro}
          className={cn(ui.btnIcono, 'shrink-0', filtroAbierto && 'ring-1 ring-primary bg-primary/10')}
          title="Filtros y resaltado"
          aria-label="Abrir filtros"
          aria-expanded={filtroAbierto}
        >
          <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', filtroAbierto && 'rotate-180')} />
        </button>

        <div className="hidden @[440px]:flex items-center border border-outline-variant rounded shrink-0">
          <button
            type="button"
            onClick={() => onCambiarDensidad('compacta')}
            className={cn(
              'p-1 transition-colors',
              densidad === 'compacta' ? 'bg-primary/15 text-primary' : 'text-on-surface-variant hover:text-on-surface',
            )}
            title="Densidad compacta"
            aria-label="Densidad compacta"
          >
            <Minus className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => onCambiarDensidad('normal')}
            className={cn(
              'p-1 transition-colors',
              densidad === 'normal' ? 'bg-primary/15 text-primary' : 'text-on-surface-variant hover:text-on-surface',
            )}
            title="Densidad normal"
            aria-label="Densidad normal"
          >
            <ArrowDownUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => onCambiarDensidad('amplia')}
            className={cn(
              'p-1 transition-colors',
              densidad === 'amplia' ? 'bg-primary/15 text-primary' : 'text-on-surface-variant hover:text-on-surface',
            )}
            title="Densidad amplia"
            aria-label="Densidad amplia"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
