import React, { useMemo, useRef, useState, useLayoutEffect } from 'react';
import {
  Search,
  ArrowDown,
  ArrowUp,
  Download,
  Send,
  GitPullRequest,
  GitCompare,
  Archive,
  Globe,
  Terminal,
  History,
  Undo2,
  RefreshCw,
  FolderPlus,
  User,
  GraduationCap,
  Layers,
  GitBranch,
  PanelLeft,
  PanelRight,
  Plus,
} from 'lucide-react';
import { ModalCapa } from './ui/modal-capa';
import { cn } from '../lib/utils';

export type AccionPaleta =
  | 'fetch'
  | 'pull'
  | 'push'
  | 'refresh'
  | 'commit'
  | 'stageAll'
  | 'comparar'
  | 'stash'
  | 'remotos'
  | 'consola'
  | 'timeline'
  | 'deshacer'
  | 'identidad'
  | 'nacimiento'
  | 'aprendizaje'
  | 'seccionHistoria'
  | 'seccionCambios'
  | 'seccionForjas'
  | 'toggleRamas'
  | 'toggleStaging';

interface PaletaComandosProps {
  onCerrar: () => void;
  onAccion: (accion: AccionPaleta) => void;
  puedeDeshacer?: boolean;
  modoAprendizaje?: boolean;
  tieneRepo?: boolean;
}

interface DefinicionComando {
  id: AccionPaleta;
  label: string;
  hint: string;
  categoria: string;
  atajo?: string;
  requiereRepo?: boolean;
  icon: React.ReactNode;
}

function construirAcciones(modoAprendizaje: boolean): DefinicionComando[] {
  return [
    {
      id: 'fetch',
      label: 'Fetch',
      hint: 'Traer referencias del remoto (--all --prune)',
      categoria: 'Remoto',
      requiereRepo: true,
      icon: <Download className="w-4 h-4" />,
    },
    {
      id: 'pull',
      label: 'Pull',
      hint: 'Integrar cambios del remoto en la rama actual',
      categoria: 'Remoto',
      requiereRepo: true,
      icon: <ArrowDown className="w-4 h-4" />,
    },
    {
      id: 'push',
      label: 'Push',
      hint: 'Enviar commits locales al remoto',
      categoria: 'Remoto',
      requiereRepo: true,
      icon: <ArrowUp className="w-4 h-4" />,
    },
    {
      id: 'remotos',
      label: 'Gestor de remotos',
      hint: 'Añadir, listar o eliminar remotos del repositorio',
      categoria: 'Remoto',
      requiereRepo: true,
      icon: <Globe className="w-4 h-4" />,
    },
    {
      id: 'refresh',
      label: 'Recargar repositorio',
      hint: 'Actualizar estado, ramas y grafo de commits',
      categoria: 'Remoto',
      requiereRepo: true,
      icon: <RefreshCw className="w-4 h-4" />,
    },
    {
      id: 'comparar',
      label: 'Comparar ramas y merge',
      hint: 'Inspeccionar diferencias y previsualizar fusión',
      categoria: 'Ramas y cambios',
      requiereRepo: true,
      icon: <GitCompare className="w-4 h-4" />,
    },
    {
      id: 'stash',
      label: 'Gestor de stash',
      hint: 'Guardar, aplicar o descartar cambios temporales',
      categoria: 'Ramas y cambios',
      requiereRepo: true,
      icon: <Archive className="w-4 h-4" />,
    },
    {
      id: 'stageAll',
      label: 'Preparar todos los cambios',
      hint: 'Mover todos los archivos modificados a staging',
      categoria: 'Ramas y cambios',
      atajo: 'Ctrl+Shift+A',
      requiereRepo: true,
      icon: <Plus className="w-4 h-4" />,
    },
    {
      id: 'commit',
      label: 'Enfocar mensaje de commit',
      hint: 'Ir directo al campo de asunto del commit',
      categoria: 'Ramas y cambios',
      requiereRepo: true,
      icon: <Send className="w-4 h-4" />,
    },
    {
      id: 'seccionHistoria',
      label: 'Ir a Historia (grafo)',
      hint: 'Ver el grafo de commits y referencias',
      categoria: 'Navegación y paneles',
      requiereRepo: true,
      icon: <GitBranch className="w-4 h-4" />,
    },
    {
      id: 'seccionCambios',
      label: 'Ir a Cambios (staging)',
      hint: 'Abrir vista enfocada de archivos, diffs y commit',
      categoria: 'Navegación y paneles',
      requiereRepo: true,
      icon: <Layers className="w-4 h-4" />,
    },
    {
      id: 'seccionForjas',
      label: 'Ir a PRs / MRs',
      hint: 'Listar y crear solicitudes en GitHub o GitLab',
      categoria: 'Navegación y paneles',
      requiereRepo: true,
      icon: <GitPullRequest className="w-4 h-4" />,
    },
    {
      id: 'toggleRamas',
      label: 'Alternar panel de Ramas y Tags',
      hint: 'Abrir, plegar o cerrar el panel izquierdo',
      categoria: 'Navegación y paneles',
      requiereRepo: true,
      icon: <PanelLeft className="w-4 h-4" />,
    },
    {
      id: 'toggleStaging',
      label: 'Alternar panel de Staging',
      hint: 'Abrir, plegar o cerrar el panel derecho',
      categoria: 'Navegación y paneles',
      requiereRepo: true,
      icon: <PanelRight className="w-4 h-4" />,
    },
    {
      id: 'consola',
      label: 'Consola Git',
      hint: 'Mostrar u ocultar salida de comandos y reflog',
      categoria: 'Herramientas',
      icon: <Terminal className="w-4 h-4" />,
    },
    {
      id: 'timeline',
      label: 'Timeline de operaciones',
      hint: 'Revisar historial local y puntos de recuperación',
      categoria: 'Herramientas',
      requiereRepo: true,
      icon: <History className="w-4 h-4" />,
    },
    {
      id: 'deshacer',
      label: 'Deshacer última operación',
      hint: 'Revertir la última mutación recuperable del journal',
      categoria: 'Herramientas',
      requiereRepo: true,
      icon: <Undo2 className="w-4 h-4" />,
    },
    {
      id: 'nacimiento',
      label: 'Clonar o inicializar repositorio',
      hint: 'Crear un repo nuevo o clonar uno en PROJECTS_ROOT',
      categoria: 'Herramientas',
      icon: <FolderPlus className="w-4 h-4" />,
    },
    {
      id: 'identidad',
      label: 'Identidad Git',
      hint: 'Configurar nombre y correo para commits',
      categoria: 'Herramientas',
      icon: <User className="w-4 h-4" />,
    },
    {
      id: 'aprendizaje',
      label: modoAprendizaje ? 'Desactivar modo aprendizaje' : 'Activar modo aprendizaje',
      hint: 'Mostrar explicaciones después de operaciones Git',
      categoria: 'Herramientas',
      icon: <GraduationCap className="w-4 h-4" />,
    },
  ];
}

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function agruparVisibles(
  acciones: DefinicionComando[],
  filtro: string,
  tieneRepo: boolean,
  puedeDeshacer: boolean,
) {
  const termino = normalizar(filtro.trim());
  const visibles = acciones
    .filter((a) => !a.requiereRepo || tieneRepo)
    .filter((a) =>
      termino.length === 0
        ? true
        : normalizar(`${a.label} ${a.hint} ${a.categoria}`).includes(termino),
    )
    .map((accion) => ({
      ...accion,
      disabled: accion.id === 'deshacer' && !puedeDeshacer,
    }));

  const grupos = new Map<string, { accion: (typeof visibles)[number]; idx: number }[]>();

  visibles.forEach((accion, idx) => {
    const lista = grupos.get(accion.categoria) ?? [];
    lista.push({ accion, idx });
    grupos.set(accion.categoria, lista);
  });

  return { visibles, grupos: [...grupos.entries()] };
}

export const PaletaComandos: React.FC<PaletaComandosProps> = ({
  onCerrar,
  onAccion,
  puedeDeshacer = false,
  modoAprendizaje = false,
  tieneRepo = true,
}) => {
  const [filtro, setFiltro] = useState('');
  const [activo, setActivo] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const acciones = useMemo(() => construirAcciones(modoAprendizaje), [modoAprendizaje]);
  const { visibles, grupos } = useMemo(
    () => agruparVisibles(acciones, filtro, tieneRepo, puedeDeshacer),
    [acciones, filtro, tieneRepo, puedeDeshacer],
  );

  useLayoutEffect(() => {
    inputRef.current?.focus();
  }, []);

  const cerrar = () => {
    setFiltro('');
    onCerrar();
  };

  const ejecutar = (item: (typeof visibles)[number]) => {
    if (item.disabled) return;
    onAccion(item.id);
    cerrar();
  };

  const onFiltroChange = (valor: string) => {
    setFiltro(valor);
    setActivo(0);
  };

  return (
    <ModalCapa
      ancho="paleta"
      onCerrar={cerrar}
      labelledBy="titulo-paleta"
      className="bg-surface-container p-0 overflow-hidden"
    >
      <div className="flex items-center px-4 py-3 border-b border-outline-variant bg-surface-container-high">
        <Search className="w-4 h-4 text-on-surface-variant mr-2 shrink-0" aria-hidden="true" />
        <label htmlFor="paleta-filtro" id="titulo-paleta" className="sr-only">
          Paleta de comandos
        </label>
        <input
          id="paleta-filtro"
          ref={inputRef}
          value={filtro}
          onChange={(e) => onFiltroChange(e.target.value)}
          placeholder="Buscar comando o acción…"
          className="flex-1 bg-transparent font-mono text-code-md text-on-surface focus:outline-none placeholder:text-on-surface-variant/50"
          onKeyDown={(e) => {
            if (e.key === 'Escape') cerrar();
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActivo((i) => Math.min(i + 1, Math.max(0, visibles.length - 1)));
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActivo((i) => Math.max(i - 1, 0));
            }
            if (e.key === 'Home') {
              e.preventDefault();
              setActivo(0);
            }
            if (e.key === 'End') {
              e.preventDefault();
              setActivo(Math.max(0, visibles.length - 1));
            }
            if (e.key === 'Enter' && visibles[activo]) {
              e.preventDefault();
              ejecutar(visibles[activo]);
            }
          }}
        />
        <kbd className="font-mono text-code-sm text-on-surface-variant bg-surface px-1.5 py-0.5 rounded border border-outline-variant ml-2">
          Esc
        </kbd>
      </div>

      <div role="listbox" aria-label="Comandos disponibles" className="py-2 max-h-80 overflow-y-auto">
        {visibles.length === 0 ? (
          <p className="px-4 py-6 text-label-md text-on-surface-variant/70 text-center">
            Sin coincidencias para «{filtro}»
          </p>
        ) : (
          grupos.map(([cat, items]) => (
            <div key={cat} className="mb-1 last:mb-0">
              <div className="px-4 py-1">
                <span className="text-label-caps text-on-surface-variant uppercase opacity-75">
                  {cat}
                </span>
              </div>
              {items.map(({ accion: a, idx }) => {
                const seleccionado = idx === activo;
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="option"
                    aria-selected={seleccionado}
                    disabled={a.disabled}
                    onClick={() => ejecutar(a)}
                    onMouseEnter={() => setActivo(idx)}
                    className={cn(
                      'w-full flex items-center justify-between gap-3 px-4 py-2 transition-colors group disabled:opacity-40 disabled:cursor-not-allowed text-left',
                      seleccionado
                        ? 'bg-surface-container-highest border-l-2 border-primary'
                        : 'hover:bg-surface-container-highest border-l-2 border-transparent',
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={cn(
                          'shrink-0',
                          seleccionado ? 'text-primary' : 'text-on-surface-variant group-hover:text-primary',
                        )}
                      >
                        {a.icon}
                      </span>
                      <span
                        className={cn(
                          'text-label-md shrink-0',
                          seleccionado ? 'text-primary' : 'text-on-surface group-hover:text-primary',
                        )}
                      >
                        {a.label}
                      </span>
                      <span className="text-label-md text-on-surface-variant/70 truncate hidden sm:inline">
                        {a.hint}
                      </span>
                    </div>
                    {a.atajo && (
                      <kbd
                        className={cn(
                          'font-mono text-[11px] px-1.5 py-0.5 rounded border shrink-0',
                          seleccionado
                            ? 'bg-surface-dim text-primary border-primary'
                            : 'bg-surface-dim text-on-surface-variant border-outline-variant',
                        )}
                      >
                        {a.atajo}
                      </kbd>
                    )}
                  </button>
                );
              })}
            </div>
          ))
        )}
      </div>

      <div className="flex items-center justify-between px-4 py-2 border-t border-outline-variant bg-surface-container-low text-code-sm text-on-surface-variant">
        <span>↑↓ navegar · ↵ ejecutar</span>
        <span>Ctrl+K / Cmd+K</span>
      </div>
    </ModalCapa>
  );
};
