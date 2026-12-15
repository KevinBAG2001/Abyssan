import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronDown, MoreHorizontal } from 'lucide-react';
import { ui } from '../../lib/diseno';
import { cn } from '../../lib/utils';

export type ItemMenuOverflow = {
  id: string;
  label: string;
  icon?: ReactNode;
  atajo?: string;
  title?: string;
  activo?: boolean;
  separadorAntes?: boolean;
  onClick: () => void;
  disabled?: boolean;
  hidden?: boolean;
};

type MenuOverflowAccionesProps = {
  items: ItemMenuOverflow[];
  className?: string;
};

export function MenuOverflowAcciones({ items, className }: MenuOverflowAccionesProps) {
  const [abierto, setAbierto] = useState(false);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const botonRef = useRef<HTMLButtonElement>(null);
  const itemsRef = useRef<Array<HTMLButtonElement | null>>([]);

  const visibles = items.filter((i) => !i.hidden);

  const cerrar = useCallback((devolverFoco = false) => {
    setAbierto(false);
    if (devolverFoco) {
      requestAnimationFrame(() => botonRef.current?.focus());
    }
  }, []);

  const enfocarIndice = useCallback(
    (indiceInicial: number, direccion: 1 | -1 = 1) => {
      const total = visibles.length;
      if (total === 0) return;
      for (let paso = 0; paso < total; paso++) {
        const idx = (indiceInicial + paso * direccion + total) % total;
        if (!visibles[idx]?.disabled) {
          itemsRef.current[idx]?.focus();
          return;
        }
      }
    },
    [visibles],
  );

  useEffect(() => {
    if (!abierto) return;
    const onDocMouseDown = (e: MouseEvent) => {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node)) {
        setAbierto(false);
      }
    };
    const onDocKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cerrar(true);
      }
    };
    document.addEventListener('mousedown', onDocMouseDown);
    document.addEventListener('keydown', onDocKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown);
      document.removeEventListener('keydown', onDocKeyDown);
    };
  }, [abierto, cerrar]);

  if (visibles.length === 0) return null;

  const onBotonKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      if (!abierto) {
        e.preventDefault();
        setAbierto(true);
        requestAnimationFrame(() => enfocarIndice(0, 1));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setAbierto(true);
      requestAnimationFrame(() => enfocarIndice(visibles.length - 1, -1));
    }
  };

  const onMenuKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const actual = itemsRef.current.findIndex((el) => el === document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      enfocarIndice(actual < 0 ? 0 : actual + 1, 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      enfocarIndice(actual < 0 ? visibles.length - 1 : actual - 1, -1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      enfocarIndice(0, 1);
    } else if (e.key === 'End') {
      e.preventDefault();
      enfocarIndice(visibles.length - 1, -1);
    } else if (e.key === 'Tab') {
      cerrar(false);
    }
  };

  return (
    <div ref={contenedorRef} className={cn('relative shrink-0', className)}>
      <button
        ref={botonRef}
        type="button"
        data-testid="btn-mas-acciones"
        className={cn(
          ui.btnSecundario,
          'px-2.5 whitespace-nowrap shrink-0',
          abierto && 'border-primary/70 bg-surface-container-highest',
        )}
        title="Más acciones"
        aria-label="Más acciones"
        aria-expanded={abierto}
        aria-haspopup="menu"
        onClick={() => setAbierto((v) => !v)}
        onKeyDown={onBotonKeyDown}
      >
        <MoreHorizontal className="w-3.5 h-3.5 text-on-surface-variant shrink-0" aria-hidden />
        <span className="hidden sm:inline">Más acciones</span>
        <ChevronDown
          className={cn('hidden sm:block w-3 h-3 text-on-surface-variant transition-transform', abierto && 'rotate-180')}
          aria-hidden
        />
      </button>

      {abierto && (
        <div
          role="menu"
          aria-label="Más acciones"
          onKeyDown={onMenuKeyDown}
          className="absolute right-0 top-full z-50 mt-1.5 min-w-[16rem] max-h-[min(75dvh,28rem)] overflow-y-auto rounded border border-outline bg-surface-container-low py-1 shadow-2xl"
        >
          {visibles.map((item, idx) => (
            <div key={item.id}>
              {item.separadorAntes && idx > 0 && (
                <div role="separator" className="my-1 h-px bg-outline-variant" />
              )}
              <button
                ref={(el) => {
                  itemsRef.current[idx] = el;
                }}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                title={item.title}
                className={cn(
                  'w-full flex items-center justify-between gap-3 px-3 py-2 text-left text-label-md text-on-surface hover:bg-surface-container-high focus:bg-surface-container-high focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed transition-colors',
                  item.activo && 'text-tertiary-fixed',
                )}
                onClick={() => {
                  item.onClick();
                  cerrar(false);
                }}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {item.icon && <span className="shrink-0 flex items-center">{item.icon}</span>}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.atajo && (
                  <kbd className="font-mono text-[10px] text-on-surface-variant bg-surface-container-highest px-1.5 py-0.5 rounded border border-outline-variant shrink-0">
                    {item.atajo}
                  </kbd>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
