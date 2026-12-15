import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  RefreshCw,
  Archive,
  Terminal,
  Globe,
  GitCompare,
  Download,
  Undo2,
  GitPullRequest,
  History,
  GraduationCap,
  Command,
  FolderPlus,
} from 'lucide-react';
import { GitRepoStatus } from '../../types/git';
import { ui } from '../../lib/diseno';
import { cn } from '../../lib/utils';
import { GlifoAvatar, useAvatarIdentidad } from '../ui/avatares-identidad';
import { MenuOverflowAcciones, type ItemMenuOverflow } from './MenuOverflowAcciones';

interface AccionesRepositorioProps {
  status: GitRepoStatus | null;
  loading: boolean;
  modoPull: 'merge' | 'rebase';
  puedeDeshacer: boolean;
  motivoDeshacer?: string;
  modoAprendizaje: boolean;
  onPull: () => void;
  onPush: () => void;
  onRefresh: () => void;
  onFetch: () => void;
  onOpenStashModal: () => void;
  onOpenRemoteModal: () => void;
  onOpenCompareModal: () => void;
  onToggleConsole: () => void;
  onOpenForjas: () => void;
  onOpenNacimiento: () => void;
  onDeshacer: () => void;
  onOpenTimeline: () => void;
  onOpenIdentidad: () => void;
  onCambiarModoPull: (modo: 'merge' | 'rebase') => void;
  onCambiarModoAprendizaje: (activo: boolean) => void;
  onAbrirPaleta: () => void;
}

export const AccionesRepositorio: React.FC<AccionesRepositorioProps> = ({
  status,
  loading,
  modoPull,
  puedeDeshacer,
  motivoDeshacer,
  modoAprendizaje,
  onPull,
  onPush,
  onRefresh,
  onFetch,
  onOpenStashModal,
  onOpenRemoteModal,
  onOpenCompareModal,
  onToggleConsole,
  onOpenForjas,
  onOpenNacimiento,
  onDeshacer,
  onOpenTimeline,
  onOpenIdentidad,
  onCambiarModoPull,
  onCambiarModoAprendizaje,
  onAbrirPaleta,
}) => {
  const { avatarId } = useAvatarIdentidad();

  const itemsOverflow: ItemMenuOverflow[] = [
    {
      id: 'paleta',
      label: 'Paleta de comandos',
      icon: <Command className="w-3.5 h-3.5 text-primary" />,
      atajo: 'Ctrl+K',
      onClick: onAbrirPaleta,
    },
    {
      id: 'compare',
      label: 'Comparar ramas y merge',
      icon: <GitCompare className="w-3.5 h-3.5 text-secondary" />,
      separadorAntes: true,
      onClick: onOpenCompareModal,
    },
    {
      id: 'forjas',
      label: 'PRs y MRs (Forjas)',
      icon: <GitPullRequest className="w-3.5 h-3.5 text-secondary" />,
      onClick: onOpenForjas,
    },
    {
      id: 'stash',
      label: 'Stash',
      icon: <Archive className="w-3.5 h-3.5 text-ember" />,
      onClick: onOpenStashModal,
    },
    {
      id: 'remotos',
      label: 'Remotos',
      icon: <Globe className="w-3.5 h-3.5 text-secondary" />,
      onClick: onOpenRemoteModal,
    },
    {
      id: 'nacimiento',
      label: 'Clonar o inicializar repo',
      icon: <FolderPlus className="w-3.5 h-3.5 text-primary" />,
      onClick: onOpenNacimiento,
    },
    {
      id: 'timeline',
      label: 'Timeline de operaciones',
      icon: <History className="w-3.5 h-3.5 text-secondary" />,
      separadorAntes: true,
      onClick: onOpenTimeline,
    },
    {
      id: 'deshacer',
      label: 'Deshacer última operación',
      icon: <Undo2 className="w-3.5 h-3.5 text-on-surface-variant" />,
      title: puedeDeshacer ? 'Deshacer última operación' : motivoDeshacer || 'Nada que deshacer',
      onClick: onDeshacer,
      disabled: loading || !puedeDeshacer,
    },
    {
      id: 'consola',
      label: 'Consola Git',
      icon: <Terminal className="w-3.5 h-3.5 text-primary" />,
      onClick: onToggleConsole,
    },
    {
      id: 'refresh',
      label: 'Recargar repositorio',
      icon: <RefreshCw className={cn('w-3.5 h-3.5 text-on-surface-variant', loading && 'animate-spin text-primary')} />,
      onClick: onRefresh,
      disabled: loading,
    },
    {
      id: 'identidad',
      label: 'Identidad Git',
      icon: (
        <span className="size-4 overflow-hidden rounded-full ring-1 ring-primary/40">
          <GlifoAvatar id={avatarId} className="block size-4 [&_svg]:size-full" />
        </span>
      ),
      separadorAntes: true,
      onClick: onOpenIdentidad,
    },
    {
      id: 'aprendizaje',
      label: modoAprendizaje ? 'Modo aprendizaje: activo' : 'Modo aprendizaje',
      icon: (
        <GraduationCap
          className={cn('w-3.5 h-3.5', modoAprendizaje ? 'text-tertiary-fixed-dim' : 'text-on-surface-variant')}
        />
      ),
      activo: modoAprendizaje,
      onClick: () => onCambiarModoAprendizaje(!modoAprendizaje),
    },
  ];

  return (
    <div className="flex min-w-0 items-center justify-end gap-1.5 shrink-0">
      {status && <IndicadorSyncRemoto behind={status.behind} ahead={status.ahead} />}

      <button
        type="button"
        onClick={onFetch}
        disabled={loading}
        className={cn(ui.btnSecundario, 'shrink-0 px-2.5 max-sm:px-2')}
        title="Fetch --all --prune"
        aria-label="Fetch"
      >
        <Download className="w-3.5 h-3.5 text-secondary shrink-0" aria-hidden />
        <span className="hidden md:inline">Fetch</span>
      </button>

      <div className="flex shrink-0 items-center">
        <button
          type="button"
          onClick={onPull}
          disabled={loading}
          className={cn(ui.btnSecundario, 'rounded-r-none border-r-0 px-2.5 max-sm:px-2')}
          title={`Pull (${modoPull})`}
          aria-label={`Pull (${modoPull})`}
        >
          <ArrowDown className="w-3.5 h-3.5 text-secondary shrink-0" aria-hidden />
          <span className="hidden md:inline">Pull</span>
        </button>
        <select
          value={modoPull}
          onChange={(e) => onCambiarModoPull(e.target.value as 'merge' | 'rebase')}
          className="h-[30px] rounded-r border border-outline-variant bg-surface-container-high px-1 text-[11px] text-on-surface-variant focus:border-primary focus:outline-none max-sm:max-w-[3.75rem]"
          title="Modo de pull"
          aria-label="Modo de pull"
        >
          <option value="merge">merge</option>
          <option value="rebase">rebase</option>
        </select>
      </div>

      <button
        type="button"
        onClick={onPush}
        disabled={loading}
        className={cn(ui.btnPrimario, 'shrink-0 px-3 max-sm:px-2.5')}
        title="Enviar la rama al remoto (en Docker hace falta OAuth o ABYSSAN_GITHUB_TOKEN)"
        aria-label="Push"
      >
        <ArrowUp className="w-3.5 h-3.5 shrink-0" aria-hidden />
        <span className="hidden sm:inline">Push</span>
      </button>

      <MenuOverflowAcciones items={itemsOverflow} />
    </div>
  );
};

function IndicadorSyncRemoto({ behind, ahead }: { behind: number; ahead: number }) {
  return (
    <div className="hidden lg:flex shrink-0 items-center gap-1.5 rounded border border-outline-variant bg-surface-container px-2 py-1 text-label-md text-on-surface-variant whitespace-nowrap">
      <span className="flex items-center text-secondary" title="Commits por detrás del remoto">
        <ArrowDown className="mr-0.5 w-3.5 h-3.5" aria-hidden />
        {behind}
      </span>
      <span className="text-outline-variant">|</span>
      <span className="flex items-center text-primary" title="Commits por delante del remoto">
        <ArrowUp className="mr-0.5 w-3.5 h-3.5" aria-hidden />
        {ahead}
      </span>
    </div>
  );
}
