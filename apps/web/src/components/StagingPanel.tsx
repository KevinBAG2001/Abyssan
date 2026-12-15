import React, { useState } from 'react';
import {
  FileCode,
  FilePlus,
  FileEdit,
  FileX,
  Plus,
  Minus,
  Send,
  AlertCircle,
  Layers,
  Split,
  Trash2,
  Ban,
  CheckCircle2,
  Pencil,
  PanelRightClose,
  X,
} from 'lucide-react';
import { GitFileStatus, GitRepoStatus } from '../types/git';
import { ui } from '../lib/diseno';
import { cn } from '../lib/utils';

interface StagingPanelProps {
  status: GitRepoStatus | null;
  selectedFile: GitFileStatus | null;
  loading: boolean;
  className?: string;
  esDrawer?: boolean;
  onCerrar?: () => void;
  onSelectFile: (file: GitFileStatus) => void;
  onStageFile: (filePath: string) => void;
  onStageAll: () => void;
  onUnstageFile: (filePath: string) => void;
  onCommit: (message: string, description?: string) => void;
  onOpenConflictResolver: (filePath: string) => void;
  onDiscardFile: (filePath: string) => void;
  onAbortMerge: () => void;
  onContinuarMerge: () => void;
  onAmend: (message: string) => void;
}

function iconoEstadoArchivo(fileStatus: GitFileStatus['status']) {
  switch (fileStatus) {
    case 'added':
    case 'untracked':
      return <FilePlus className="w-3.5 h-3.5 text-secondary shrink-0" />;
    case 'modified':
      return <FileEdit className="w-3.5 h-3.5 text-ember shrink-0" />;
    case 'deleted':
      return <FileX className="w-3.5 h-3.5 text-error shrink-0" />;
    case 'conflicted':
      return <AlertCircle className="w-3.5 h-3.5 text-magma animate-pulse shrink-0" />;
    default:
      return <FileCode className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />;
  }
}

export const StagingPanel: React.FC<StagingPanelProps> = ({
  status,
  selectedFile,
  loading,
  className,
  esDrawer = false,
  onCerrar,
  onSelectFile,
  onStageFile,
  onStageAll,
  onUnstageFile,
  onCommit,
  onOpenConflictResolver,
  onDiscardFile,
  onAbortMerge,
  onContinuarMerge,
  onAmend,
}) => {
  const [commitSummary, setCommitSummary] = useState('');
  const [commitDescription, setCommitDescription] = useState('');

  const unstagedFiles = status?.files.filter((f) => !f.staged) || [];
  const stagedFiles = status?.files.filter((f) => f.staged) || [];

  const handleCommitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (commitSummary.trim()) {
      onCommit(commitSummary.trim(), commitDescription.trim() || undefined);
      setCommitSummary('');
      setCommitDescription('');
    }
  };

  return (
    <aside
      data-testid="panel-staging"
      aria-label="Panel de staging y commit"
      className={cn(
        'w-full min-w-0 bg-surface-container-low border-l border-outline-variant flex flex-col h-full select-none overflow-hidden',
        className,
      )}
    >
      {status?.isMerging && (
        <div className="px-3 py-2.5 bg-error-container/20 border-b border-error/30 flex flex-col gap-2 shrink-0">
          <div className="flex items-center gap-2 text-error">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="text-label-md font-semibold">Fusión en progreso</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onContinuarMerge}
              disabled={loading}
              className={cn(ui.btnPrimario, 'flex-1 py-1 text-label-md')}
            >
              <CheckCircle2 className="w-3 h-3" />
              Continuar
            </button>
            <button
              type="button"
              onClick={onAbortMerge}
              disabled={loading}
              className={cn(ui.btnDestructivo, 'flex-1 py-1 text-label-md')}
            >
              <Ban className="w-3 h-3" />
              Abortar
            </button>
          </div>
        </div>
      )}

      <div className="px-3 py-2.5 border-b border-outline-variant flex items-center justify-between gap-1.5 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Layers className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden />
          <span className={cn(ui.labelCaps, 'whitespace-nowrap')}>
            Staging ({unstagedFiles.length + stagedFiles.length})
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {unstagedFiles.length > 0 && (
            <button
              type="button"
              onClick={onStageAll}
              disabled={loading}
              className={cn(ui.btnPrimario, 'py-1 px-2 text-[11px] shrink-0 whitespace-nowrap')}
            >
              <Plus className="w-3 h-3" aria-hidden />
              Preparar todo
            </button>
          )}
          {onCerrar && (
            <button
              type="button"
              onClick={onCerrar}
              className="p-1 hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface rounded transition-colors"
              title={esDrawer ? 'Cerrar panel de staging (Esc)' : 'Plegar panel de staging'}
              aria-label={esDrawer ? 'Cerrar panel de staging' : 'Plegar panel de staging'}
            >
              {esDrawer ? <X className="w-4 h-4" /> : <PanelRightClose className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4 min-h-0">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className={ui.labelCaps}>Sin preparar ({unstagedFiles.length})</span>
          </div>

          {unstagedFiles.length === 0 ? (
            <div className="text-code-sm text-on-surface-variant/60 py-1 italic">No hay cambios pendientes</div>
          ) : (
            <div className={cn(ui.panelInset, 'divide-y divide-outline-variant/50')}>
              {unstagedFiles.map((file) => {
                const isSelected = selectedFile?.path === file.path && !selectedFile.staged;
                const isConflicted = file.status === 'conflicted';

                return (
                  <div
                    key={`unstaged-${file.path}`}
                    className={cn(
                      'group flex items-center justify-between px-2 py-1.5 text-label-md transition-colors gap-1',
                      isConflicted
                        ? 'bg-error/10 text-error border-l-2 border-error'
                        : isSelected
                          ? 'bg-surface-container-high text-on-surface'
                          : 'text-on-surface-variant hover:bg-surface-container-high/60 hover:text-on-surface'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (isConflicted) onOpenConflictResolver(file.path);
                        else onSelectFile(file);
                      }}
                      title={file.path}
                      className="flex items-center gap-2 truncate pr-1 text-left min-w-0 flex-1"
                    >
                      {iconoEstadoArchivo(file.status)}
                      <span className="truncate font-mono text-code-sm">{file.path}</span>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      {isConflicted ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenConflictResolver(file.path);
                          }}
                          className="px-2 py-0.5 bg-magma hover:brightness-110 text-void font-bold text-[10px] rounded flex items-center gap-1 transition-colors"
                          title="Resolver conflicto"
                        >
                          <Split className="w-2.5 h-2.5" />
                          Resolver
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDiscardFile(file.path);
                            }}
                            className="p-1 hover:bg-error/20 text-error rounded"
                            title="Descartar cambios"
                            aria-label={`Descartar ${file.path}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onStageFile(file.path);
                            }}
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-primary hover:bg-primary/20 font-medium text-[11px]"
                            title="Mover a staging"
                            aria-label={`Preparar ${file.path}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Preparar
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className={cn(ui.labelCaps, 'text-secondary')}>Preparados ({stagedFiles.length})</span>
          </div>

          {stagedFiles.length === 0 ? (
            <div className="text-code-sm text-on-surface-variant/60 py-1 italic">Ningún archivo en staging</div>
          ) : (
            <div className={cn(ui.panelInset, 'border-secondary-container/45 bg-surface-container-high/30 divide-y divide-outline-variant/50')}>
              {stagedFiles.map((file) => {
                const isSelected = selectedFile?.path === file.path && selectedFile.staged;
                return (
                  <div
                    key={`staged-${file.path}`}
                    className={cn(
                      'group flex items-center justify-between px-2 py-1.5 text-label-md transition-colors',
                      isSelected ? 'bg-secondary-container/20 text-on-surface' : 'text-on-surface-variant hover:bg-surface-container-high/60 hover:text-on-surface'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectFile(file)}
                      title={file.path}
                      className="flex items-center gap-2 truncate pr-2 text-left min-w-0 flex-1"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-secondary shrink-0" />
                      {iconoEstadoArchivo(file.status)}
                      <span className="truncate font-mono text-code-sm">{file.path}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUnstageFile(file.path);
                      }}
                      className="inline-flex items-center gap-0.5 p-1 hover:bg-error/20 text-error rounded shrink-0"
                      title="Quitar de staging"
                      aria-label={`Quitar ${file.path} de staging`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="p-3 border-t border-outline-variant bg-surface-container shrink-0">
        <form
          onSubmit={handleCommitSubmit}
          className="space-y-2"
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') handleCommitSubmit(e);
          }}
        >
          <label htmlFor="abyssan-commit-input" className="block text-label-caps text-on-surface-variant">
            Mensaje de commit
          </label>
          <input
            id="abyssan-commit-input"
            type="text"
            value={commitSummary}
            onChange={(e) => setCommitSummary(e.target.value)}
            placeholder="Asunto del commit…"
            className={ui.inputUnderline}
          />
          <label htmlFor="abyssan-commit-desc" className="block text-label-caps text-on-surface-variant">
            Descripción (opcional)
          </label>
          <textarea
            id="abyssan-commit-desc"
            value={commitDescription}
            onChange={(e) => setCommitDescription(e.target.value)}
            rows={2}
            placeholder="Descripción ampliada…"
            className={cn(ui.input, 'resize-none')}
          />
          <div className="flex gap-1.5 pt-1">
            <button
              type="submit"
              disabled={!commitSummary.trim() || stagedFiles.length === 0 || loading}
              className={cn(ui.btnPrimario, 'flex-1 py-2 font-semibold')}
            >
              <Send className="w-3.5 h-3.5" />
              Confirmar ({stagedFiles.length})
            </button>
            <button
              type="button"
              disabled={!commitSummary.trim() || loading}
              onClick={() => onAmend(commitSummary.trim())}
              className={ui.btnSecundario}
              title="Enmendar el último commit"
              aria-label="Enmendar el último commit"
            >
              <Pencil className="w-3.5 h-3.5 text-ember" />
            </button>
          </div>
          {unstagedFiles.length > 0 && stagedFiles.length === 0 && (
            <p className="text-[11px] text-on-surface-variant/80 leading-relaxed pt-1">
              Primero pulsa <span className="text-primary">Preparar</span> o{' '}
              <span className="text-primary">Preparar todo</span>. Luego Confirmar. Después, Push
              en la barra superior para subir la rama.
            </p>
          )}
          {stagedFiles.length > 0 && (
            <p className="text-[11px] text-on-surface-variant/80 leading-relaxed pt-1">
              Confirmar crea el commit. Push (arriba) envía la rama al remoto.
            </p>
          )}
        </form>
      </div>
    </aside>
  );
};
