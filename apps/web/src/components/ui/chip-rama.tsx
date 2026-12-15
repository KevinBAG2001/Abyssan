import { GitBranch, Tag, Cloud, LocateFixed } from 'lucide-react';
import { ui } from '@/lib/diseno';
import { cn } from '@/lib/utils';
import { truncarListaChips, truncarNombreRama } from '@/lib/formato-ramas';

export type TipoChipRama = 'rama' | 'tag' | 'remota' | 'head';

export interface ItemChipRama {
  nombre: string;
  tipo: TipoChipRama;
}

type ChipRamaProps = {
  nombre: string;
  tipo?: TipoChipRama;
  maxCaracteres?: number;
  className?: string;
};

/** Chip de rama, remoto, tag o HEAD para grafo e inspector, con elipsis inteligente y tooltip completo. */
export function ChipRama({
  nombre,
  tipo = 'rama',
  maxCaracteres = 22,
  className,
}: ChipRamaProps) {
  const textoVisible = tipo === 'head' ? 'HEAD' : truncarNombreRama(nombre, maxCaracteres);

  if (tipo === 'tag') {
    return (
      <span
        title={nombre}
        className={cn(
          'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-gold/20 text-gold border border-gold/30 shrink-0 whitespace-nowrap',
          className,
        )}
      >
        <Tag className="w-2.5 h-2.5 shrink-0" aria-hidden />
        <span className="truncate max-w-[9rem]">{textoVisible}</span>
      </span>
    );
  }

  if (tipo === 'head') {
    return (
      <span
        title="HEAD actual"
        className={cn(
          'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-ion/20 text-tertiary-fixed border border-ion/50 shrink-0 whitespace-nowrap',
          className,
        )}
      >
        <LocateFixed className="w-2.5 h-2.5 shrink-0" aria-hidden />
        <span>HEAD</span>
      </span>
    );
  }

  if (tipo === 'remota') {
    return (
      <span
        title={nombre}
        className={cn(
          'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold text-secondary bg-secondary-container/20 border border-secondary/40 border-dashed shrink-0 whitespace-nowrap',
          className,
        )}
      >
        <Cloud className="w-2.5 h-2.5 shrink-0" aria-hidden />
        <span className="truncate max-w-[9rem]">{textoVisible}</span>
      </span>
    );
  }

  return (
    <span
      title={nombre}
      className={cn(
        ui.chipRama,
        'text-[10px] font-bold text-primary bg-primary-fixed/15 border-primary-fixed/40 shrink-0 whitespace-nowrap',
        className,
      )}
    >
      <GitBranch className="w-2.5 h-2.5 shrink-0" aria-hidden />
      <span className="truncate max-w-[9rem]">{textoVisible}</span>
    </span>
  );
}

type GrupoChipsRamasProps = {
  items: readonly ItemChipRama[];
  maxVisibles?: number;
  maxCaracteres?: number;
  className?: string;
};

/**
 * Muestra hasta `maxVisibles` chips de ramas/tags y agrupa el resto en un chip "+N"
 * con la lista completa disponible al pasar el mouse o enfocar.
 */
export function GrupoChipsRamas({
  items,
  maxVisibles = 2,
  maxCaracteres = 20,
  className,
}: GrupoChipsRamasProps) {
  if (items.length === 0) return null;
  const { visibles, ocultos, restantes } = truncarListaChips(items, maxVisibles);
  const listaCompleta = items.map((item) => item.nombre).join(', ');

  return (
    <span className={cn('inline-flex items-center gap-1 shrink-0', className)}>
      {visibles.map((item) => (
        <ChipRama
          key={`${item.tipo}:${item.nombre}`}
          nombre={item.nombre}
          tipo={item.tipo}
          maxCaracteres={maxCaracteres}
        />
      ))}
      {restantes > 0 && (
        <span
          className="group/mas relative inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-surface-container-highest text-on-surface-variant border border-outline-variant shrink-0 whitespace-nowrap cursor-default"
          title={listaCompleta}
          aria-label={`${restantes} referencias más: ${ocultos.map((o) => o.nombre).join(', ')}`}
          data-testid="chips-ramas-mas"
        >
          +{restantes}
          <span
            role="tooltip"
            className="pointer-events-none invisible opacity-0 group-hover/mas:visible group-hover/mas:opacity-100 transition-opacity absolute left-0 top-full mt-1 z-50 min-w-[10rem] max-w-[20rem] rounded border border-outline bg-surface-container-low px-2.5 py-1.5 shadow-xl text-[11px] font-mono font-normal text-on-surface flex flex-col gap-0.5"
          >
            {items.map((item) => (
              <span key={`tip:${item.tipo}:${item.nombre}`} className="truncate">
                {item.nombre}
              </span>
            ))}
          </span>
        </span>
      )}
    </span>
  );
}
