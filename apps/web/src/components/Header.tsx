import React, { useMemo } from 'react';
import { GitBranch, FolderPlus, ChevronDown } from 'lucide-react';
import { GitBranch as IGitBranch, GitRepoSummary, GitRepoStatus } from '../types/git';
import { ui } from '../lib/diseno';
import { cn } from '../lib/utils';
import { truncarNombreRama } from '../lib/formato-ramas';
import { AbyssanLogo } from './AbyssanLogo';
import { AccionesRepositorio } from './header/AccionesRepositorio';

interface HeaderProps {
  repos: GitRepoSummary[];
  branches: IGitBranch[];
  selectedRepo: string | null;
  status: GitRepoStatus | null;
  loading: boolean;
  cargandoRepos?: boolean;
  onSelectRepo: (repoPath: string) => void;
  onCheckout: (branchName: string) => void;
  onPull: () => void;
  onPush: () => void;
  onRefresh: () => void;
  onOpenStashModal: () => void;
  onOpenRemoteModal: () => void;
  onOpenCompareModal: () => void;
  onToggleConsole: () => void;
  onFetch: () => void;
  onOpenNacimiento: () => void;
  onOpenForjas: () => void;
  onDeshacer: () => void;
  onOpenTimeline: () => void;
  onOpenIdentidad: () => void;
  modoPull: 'merge' | 'rebase';
  onCambiarModoPull: (modo: 'merge' | 'rebase') => void;
  puedeDeshacer: boolean;
  motivoDeshacer?: string;
  modoAprendizaje: boolean;
  onCambiarModoAprendizaje: (activo: boolean) => void;
  onAbrirPaleta: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  repos,
  branches,
  selectedRepo,
  status,
  loading,
  cargandoRepos = false,
  onSelectRepo,
  onCheckout,
  onPull,
  onPush,
  onRefresh,
  onOpenStashModal,
  onOpenRemoteModal,
  onOpenCompareModal,
  onToggleConsole,
  onFetch,
  onOpenNacimiento,
  onOpenForjas,
  onDeshacer,
  onOpenTimeline,
  onOpenIdentidad,
  modoPull,
  onCambiarModoPull,
  puedeDeshacer,
  motivoDeshacer,
  modoAprendizaje,
  onCambiarModoAprendizaje,
  onAbrirPaleta,
}) => {
  return (
    <header
      data-testid="abyssan-header"
      className={cn(
        ui.chrome,
        'flex h-14 shrink-0 items-center justify-between gap-2 px-2.5 select-none min-w-0 sm:gap-3 sm:px-4',
      )}
    >
      <SelectorRepositorioYRama
        repos={repos}
        branches={branches}
        selectedRepo={selectedRepo}
        status={status}
        loading={loading}
        cargandoRepos={cargandoRepos}
        onSelectRepo={onSelectRepo}
        onCheckout={onCheckout}
        onOpenNacimiento={onOpenNacimiento}
      />

      {selectedRepo && (
        <AccionesRepositorio
          status={status}
          loading={loading}
          modoPull={modoPull}
          puedeDeshacer={puedeDeshacer}
          motivoDeshacer={motivoDeshacer}
          modoAprendizaje={modoAprendizaje}
          onPull={onPull}
          onPush={onPush}
          onRefresh={onRefresh}
          onFetch={onFetch}
          onOpenStashModal={onOpenStashModal}
          onOpenRemoteModal={onOpenRemoteModal}
          onOpenCompareModal={onOpenCompareModal}
          onToggleConsole={onToggleConsole}
          onOpenForjas={onOpenForjas}
          onOpenNacimiento={onOpenNacimiento}
          onDeshacer={onDeshacer}
          onOpenTimeline={onOpenTimeline}
          onOpenIdentidad={onOpenIdentidad}
          onCambiarModoPull={onCambiarModoPull}
          onCambiarModoAprendizaje={onCambiarModoAprendizaje}
          onAbrirPaleta={onAbrirPaleta}
        />
      )}
    </header>
  );
};

function SelectorRepositorioYRama({
  repos,
  branches,
  selectedRepo,
  status,
  loading,
  cargandoRepos,
  onSelectRepo,
  onCheckout,
  onOpenNacimiento,
}: {
  repos: GitRepoSummary[];
  branches: IGitBranch[];
  selectedRepo: string | null;
  status: GitRepoStatus | null;
  loading: boolean;
  cargandoRepos: boolean;
  onSelectRepo: (repoPath: string) => void;
  onCheckout: (branchName: string) => void;
  onOpenNacimiento: () => void;
}) {
  const ramasLocales = useMemo(() => branches.filter((b) => !b.isRemote), [branches]);
  const ramaActual = status?.currentBranch || '';
  const ramaEnLista = ramasLocales.some((b) => b.name === ramaActual);

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5 overflow-hidden">
      <div className="flex items-center gap-2 shrink-0">
        <AbyssanLogo tamano="md" className="sm:h-8" />
        <span className="text-headline-sm text-on-surface hidden md:inline tracking-tight font-sans">
          ABYSSAN
        </span>
      </div>

      <div className="h-5 w-px bg-outline-variant shrink-0 hidden md:block" />

      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        <label htmlFor="selector-repo" className="sr-only">
          Repositorio
        </label>
        <div className="relative flex min-w-0 max-w-[11rem] sm:max-w-[13.5rem] lg:max-w-[15rem] items-center flex-1">
          <select
            id="selector-repo"
            value={selectedRepo || ''}
            onChange={(e) => onSelectRepo(e.target.value)}
            className="w-full min-w-0 appearance-none truncate rounded border border-outline-variant bg-surface-container-high py-1.5 pl-2.5 pr-7 font-mono text-label-md text-on-surface transition-colors hover:bg-surface-container-highest focus:border-primary focus:outline-none cursor-pointer"
          >
            <option value="" disabled>
              {cargandoRepos
                ? 'Cargando repositorios…'
                : repos.length === 0
                  ? 'Sin repos en PROJECTS_ROOT'
                  : 'Seleccionar repositorio'}
            </option>
            {repos.map((repo) => (
              <option key={repo.path} value={repo.path}>
                {repo.name} (
                {selectedRepo === repo.path
                  ? status?.currentBranch || repo.currentBranch || 'git'
                  : repo.currentBranch || 'git'}
                )
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2 top-1/2 w-3.5 h-3.5 -translate-y-1/2 text-on-surface-variant"
            aria-hidden
          />
        </div>

        {selectedRepo && ramaActual && (
          <div className="relative hidden lg:flex min-w-0 max-w-[10.5rem] xl:max-w-[13.5rem] items-center shrink">
            <label htmlFor="selector-rama" className="sr-only">
              Rama actual
            </label>
            <GitBranch
              className="pointer-events-none absolute left-2 top-1/2 w-3.5 h-3.5 -translate-y-1/2 text-primary shrink-0"
              aria-hidden
            />
            <select
              id="selector-rama"
              value={ramaActual}
              disabled={loading || ramasLocales.length === 0}
              title={`Rama actual: ${ramaActual}`}
              onChange={(e) => {
                if (e.target.value && e.target.value !== ramaActual) {
                  onCheckout(e.target.value);
                }
              }}
              className="w-full min-w-0 appearance-none truncate rounded border border-outline-variant bg-surface-container py-1.5 pl-7 pr-6 font-mono text-label-md text-on-surface transition-colors hover:bg-surface-container-high focus:border-primary focus:outline-none cursor-pointer disabled:opacity-60"
            >
              {!ramaEnLista && (
                <option value={ramaActual}>{truncarNombreRama(ramaActual, 22)}</option>
              )}
              {ramasLocales.map((rama) => (
                <option key={rama.name} value={rama.name}>
                  {truncarNombreRama(rama.name, 24)}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2 top-1/2 w-3 h-3 -translate-y-1/2 text-on-surface-variant"
              aria-hidden
            />
          </div>
        )}

        {!selectedRepo && (
          <button
            type="button"
            onClick={onOpenNacimiento}
            className={cn(ui.btnSecundario, 'shrink-0 px-2.5')}
            title="Clonar o inicializar repositorio"
            aria-label="Clonar o inicializar repositorio"
          >
            <FolderPlus className="w-3.5 h-3.5 text-primary" aria-hidden />
            <span className="hidden sm:inline">Clonar / iniciar</span>
          </button>
        )}
      </div>
    </div>
  );
}
