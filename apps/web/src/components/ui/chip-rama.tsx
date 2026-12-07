import { GitBranch, Tag, Cloud, LocateFixed } from 'lucide-react';
import { ui } from '@/lib/diseno';
import { cn } from '@/lib/utils';

type ChipRamaProps = {
  nombre: string;
  tipo?: 'rama' | 'tag' | 'remota' | 'head';
  className?: string;
};

/** Chip de rama, remoto, tag o HEAD para grafo e inspector. */
export function ChipRama({ nombre, tipo = 'rama', className }: ChipRamaProps) {
  if (tipo === 'tag') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-gold/20 text-gold border border-gold/30 shrink-0',
          className
        )}
      >
        <Tag className="w-2.5 h-2.5" />
        <span className="truncate max-w-[8rem]">{nombre}</span>
      </span>
    );
  }

  if (tipo === 'head') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-ion/20 text-tertiary-fixed border border-ion/50 shrink-0',
          className
        )}
      >
        <LocateFixed className="w-2.5 h-2.5" />
        <span>HEAD</span>
      </span>
    );
  }

  if (tipo === 'remota') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold text-secondary bg-secondary-container/20 border border-secondary/40 border-dashed shrink-0',
          className
        )}
      >
        <Cloud className="w-2.5 h-2.5 shrink-0" />
        <span className="truncate max-w-[8rem]">{nombre}</span>
      </span>
    );
  }

  return (
    <span className={cn(ui.chipRama, 'text-[10px] font-bold text-primary bg-primary-fixed/15 border-primary-fixed/40', className)}>
      <GitBranch className="w-2.5 h-2.5 shrink-0" />
      <span className="truncate max-w-[8rem]">{nombre}</span>
    </span>
  );
}
