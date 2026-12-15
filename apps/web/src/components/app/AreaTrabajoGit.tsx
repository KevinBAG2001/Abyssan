import { FileDiff, GitPullRequest } from 'lucide-react';
import { Sidebar } from '../Sidebar';
import { CommitGraph } from '../CommitGraph';
import { StagingPanel } from '../StagingPanel';
import { DiffViewer } from '../DiffViewer';
import { ConflictResolver } from '../ConflictResolver';
import { ContenidoForjas } from '../ContenidoForjas';
import { BarraSeccionesTrabajo, type SeccionPrincipal } from './BarraSeccionesTrabajo';
import type {
  GitBranch,
  GitCommit,
  GitConflictData,
  GitFileStatus,
  GitRepoStatus,
  GitTag,
} from '../../types/git';
import type { InteligenciaGrafo } from '../../lib/semantica-grafo';
import type { TipoPanelLateral } from '../../lib/estado-paneles';

const REMOTOS_VACIOS: string[] = [];

type AreaTrabajoGitProps = {
  selectedRepo?: string | null;
  branches: GitBranch[];
  tags: GitTag[];
  commits: GitCommit[];
  status: GitRepoStatus | null;
  selectedFile: GitFileStatus | null;
  selectedCommit: GitCommit | null;
  currentDiff: string;
  conflictData: GitConflictData | null;
  loading: boolean;
  headDesvinculado?: boolean;
  ramaActual: string;
  ramaInspeccionada?: string | null;
  nombresRemotos?: string[];
  inteligenciaGrafo?: InteligenciaGrafo;
  seccionActiva: SeccionPrincipal;
  onCambiarSeccion: (seccion: SeccionPrincipal) => void;
  modoDrawer: boolean;
  drawerAbierto: TipoPanelLateral | null;
  izquierdoVisible: boolean;
  derechoVisible: boolean;
  onAlternarIzquierdo: () => void;
  onAlternarDerecho: () => void;
  onCerrarDrawers: () => void;
  onAbrirPaleta: () => void;
  onCheckout: (target: string) => void;
  onInspectarRama: (branch: GitBranch) => void;
  onCreateBranch: (name: string) => void;
  onCreateTag: (name: string) => void;
  onDeleteBranch: (name: string) => void;
  onRenameBranch: (actual: string, nuevo: string) => void;
  onSelectCommit: (commit: GitCommit | null) => void;
  onContextMenu: (commit: GitCommit, position: { x: number; y: number }) => void;
  onSelectFile: (file: GitFileStatus) => void;
  onStageFile: (path: string) => void;
  onStageAll: () => void;
  onUnstageFile: (path: string) => void;
  onCommit: (message: string, description?: string) => void;
  onOpenConflictResolver: (path: string) => void;
  onDiscardFile: (path: string) => void;
  onAbortMerge: () => void;
  onContinuarMerge: () => void;
  onAmend: (message: string) => void;
  onCerrarDiff: () => void;
  onCancelarConflicto: () => void;
  onResolveConflict: (content: string) => void;
  onErrorForja: (mensaje: string) => void;
  onExitoForja: (mensaje: string) => void;
  onCheckoutForjaHecho: () => void;
};

export function AreaTrabajoGit(props: AreaTrabajoGitProps) {
  const {
    selectedRepo,
    branches,
    tags,
    commits,
    status,
    selectedFile,
    selectedCommit,
    currentDiff,
    conflictData,
    loading,
    headDesvinculado = false,
    ramaActual,
    ramaInspeccionada = null,
    nombresRemotos = REMOTOS_VACIOS,
    inteligenciaGrafo,
    seccionActiva,
    onCambiarSeccion,
    modoDrawer,
    drawerAbierto,
    izquierdoVisible,
    derechoVisible,
    onAlternarIzquierdo,
    onAlternarDerecho,
    onCerrarDrawers,
    onAbrirPaleta,
    onCheckout,
    onInspectarRama,
    onCreateBranch,
    onCreateTag,
    onDeleteBranch,
    onRenameBranch,
    onSelectCommit,
    onContextMenu,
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
    onCerrarDiff,
    onCancelarConflicto,
    onResolveConflict,
    onErrorForja,
    onExitoForja,
    onCheckoutForjaHecho,
  } = props;

  const totalCambios = status?.files.length ?? 0;

  const handleInspectarRama = (branch: GitBranch) => {
    onInspectarRama(branch);
    if (modoDrawer) onCerrarDrawers();
  };

  const handleCheckoutDesdeSidebar = (target: string) => {
    onCheckout(target);
    if (modoDrawer) onCerrarDrawers();
  };

  const handleSelectFileDesdePanel = (file: GitFileStatus) => {
    onSelectFile(file);
    if (modoDrawer) onCerrarDrawers();
  };

  const handleConflictDesdePanel = (path: string) => {
    onOpenConflictResolver(path);
    if (modoDrawer) onCerrarDrawers();
  };

  const sidebarProps = {
    branches,
    tags,
    currentBranch: ramaActual,
    loading,
    headDesvinculado,
    ramaInspeccionada,
    onCheckout: handleCheckoutDesdeSidebar,
    onInspectarRama: handleInspectarRama,
    onCreateBranch,
    onCreateTag,
    onDeleteBranch,
    onRenameBranch,
  };

  const stagingProps = {
    status,
    selectedFile,
    loading,
    onSelectFile: handleSelectFileDesdePanel,
    onStageFile,
    onStageAll,
    onUnstageFile,
    onCommit,
    onOpenConflictResolver: handleConflictDesdePanel,
    onDiscardFile,
    onAbortMerge,
    onContinuarMerge,
    onAmend,
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      {selectedRepo && (
        <BarraSeccionesTrabajo
          seccionActiva={seccionActiva}
          onCambiarSeccion={(seccion) => {
            onCambiarSeccion(seccion);
            if (modoDrawer) onCerrarDrawers();
          }}
          totalCambios={totalCambios}
          modoDrawer={modoDrawer}
          izquierdoVisible={izquierdoVisible}
          derechoVisible={derechoVisible}
          onAlternarIzquierdo={onAlternarIzquierdo}
          onAlternarDerecho={onAlternarDerecho}
          onAbrirPaleta={onAbrirPaleta}
        />
      )}

      <div className="relative flex min-h-0 flex-1 overflow-hidden min-w-0">
        {!modoDrawer && izquierdoVisible && (
          <div
            id="panel-ramas-lateral"
            className="w-[236px] 2xl:w-[260px] shrink-0 h-full min-h-0 overflow-hidden"
          >
            <Sidebar {...sidebarProps} onCerrar={onAlternarIzquierdo} />
          </div>
        )}

        <main
          data-testid="abyssan-main"
          className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-surface-container-lowest"
        >
          {seccionActiva === 'historia' && (
            <VistaHistoria
              conflictData={conflictData}
              loading={loading}
              status={status}
              selectedFile={selectedFile}
              currentDiff={currentDiff}
              onCerrarDiff={onCerrarDiff}
              onResolveConflict={onResolveConflict}
              onCancelarConflicto={onCancelarConflicto}
              onAbortMerge={onAbortMerge}
              commits={commits}
              selectedCommit={selectedCommit}
              ramaActual={ramaActual}
              selectedRepo={selectedRepo}
              nombresRemotos={nombresRemotos}
              inteligenciaGrafo={inteligenciaGrafo}
              onSelectCommit={onSelectCommit}
              onContextMenu={onContextMenu}
            />
          )}

          {seccionActiva === 'cambios' && (
            <VistaCambios
              stagingProps={stagingProps}
              conflictData={conflictData}
              selectedFile={selectedFile}
              currentDiff={currentDiff}
              loading={loading}
              isMerging={status?.isMerging}
              onCerrarDiff={onCerrarDiff}
              onResolveConflict={onResolveConflict}
              onCancelarConflicto={onCancelarConflicto}
              onAbortMerge={onAbortMerge}
            />
          )}

          {seccionActiva === 'forjas' && (
            <VistaForjas
              selectedRepo={selectedRepo}
              ramaActual={ramaActual}
              branches={branches}
              onError={onErrorForja}
              onExito={onExitoForja}
              onCheckoutHecho={onCheckoutForjaHecho}
            />
          )}
        </main>

        {!modoDrawer && seccionActiva === 'historia' && derechoVisible && (
          <div
            id="panel-staging-lateral"
            className="w-[300px] 2xl:w-[320px] shrink-0 h-full min-h-0 overflow-hidden"
          >
            <StagingPanel {...stagingProps} onCerrar={onAlternarDerecho} />
          </div>
        )}

        {modoDrawer && drawerAbierto && (
          <div className="fixed inset-0 z-40 flex" role="presentation">
            <button
              type="button"
              data-testid="drawer-backdrop"
              aria-label="Cerrar panel lateral"
              onClick={onCerrarDrawers}
              className="fixed inset-0 bg-void/65 backdrop-blur-[1px] cursor-default"
            />
            {drawerAbierto === 'izquierdo' && (
              <div
                id="panel-ramas-lateral"
                data-testid="drawer-ramas"
                className="relative z-10 h-full w-[min(19rem,86vw)] shadow-2xl"
              >
                <Sidebar {...sidebarProps} esDrawer onCerrar={onCerrarDrawers} />
              </div>
            )}
            {drawerAbierto === 'derecho' && seccionActiva === 'historia' && (
              <div
                id="panel-staging-lateral"
                data-testid="drawer-staging"
                className="relative z-10 ml-auto h-full w-[min(22rem,90vw)] shadow-2xl"
              >
                <StagingPanel {...stagingProps} esDrawer onCerrar={onCerrarDrawers} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

type VistaHistoriaProps = {
  conflictData: GitConflictData | null;
  loading: boolean;
  status: GitRepoStatus | null;
  selectedFile: GitFileStatus | null;
  currentDiff: string;
  onCerrarDiff: () => void;
  onResolveConflict: (content: string) => void;
  onCancelarConflicto: () => void;
  onAbortMerge: () => void;
  commits: GitCommit[];
  selectedCommit: GitCommit | null;
  ramaActual: string;
  selectedRepo?: string | null;
  nombresRemotos: string[];
  inteligenciaGrafo?: InteligenciaGrafo;
  onSelectCommit: (commit: GitCommit | null) => void;
  onContextMenu: (commit: GitCommit, position: { x: number; y: number }) => void;
};

function VistaHistoria({
  conflictData,
  loading,
  status,
  selectedFile,
  currentDiff,
  onCerrarDiff,
  onResolveConflict,
  onCancelarConflicto,
  onAbortMerge,
  commits,
  selectedCommit,
  ramaActual,
  selectedRepo,
  nombresRemotos,
  inteligenciaGrafo,
  onSelectCommit,
  onContextMenu,
}: VistaHistoriaProps) {
  if (conflictData) {
    return (
      <ConflictResolver
        key={conflictData.filePath}
        conflictData={conflictData}
        loading={loading}
        isMerging={status?.isMerging}
        onResolve={onResolveConflict}
        onCancel={onCancelarConflicto}
        onAbortMerge={onAbortMerge}
      />
    );
  }

  if (selectedFile) {
    return (
      <div className="flex h-full min-w-0 flex-1 flex-col">
        <div className="flex h-8 shrink-0 items-center justify-between border-b border-outline-variant bg-surface-container px-3 text-code-sm sm:px-4">
          <span className="truncate text-on-surface-variant">Inspeccionando archivo</span>
          <button
            type="button"
            onClick={onCerrarDiff}
            className="ml-2 shrink-0 text-code-sm text-primary hover:underline"
          >
            Volver al grafo
          </button>
        </div>
        <DiffViewer diff={currentDiff} filePath={selectedFile.path} isStaged={selectedFile.staged} />
      </div>
    );
  }

  return (
    <CommitGraph
      commits={commits}
      selectedCommit={selectedCommit}
      currentBranch={ramaActual}
      selectedRepo={selectedRepo}
      nombresRemotos={nombresRemotos}
      inteligencia={inteligenciaGrafo}
      onSelectCommit={onSelectCommit}
      onContextMenu={onContextMenu}
    />
  );
}

function VistaCambios({
  stagingProps,
  conflictData,
  selectedFile,
  currentDiff,
  loading,
  isMerging,
  onCerrarDiff,
  onResolveConflict,
  onCancelarConflicto,
  onAbortMerge,
}: {
  stagingProps: React.ComponentProps<typeof StagingPanel>;
  conflictData: GitConflictData | null;
  selectedFile: GitFileStatus | null;
  currentDiff: string;
  loading: boolean;
  isMerging?: boolean;
  onCerrarDiff: () => void;
  onResolveConflict: (content: string) => void;
  onCancelarConflicto: () => void;
  onAbortMerge: () => void;
}) {
  const tieneVisor = Boolean(conflictData || selectedFile);

  const visor = conflictData ? (
    <ConflictResolver
      key={conflictData.filePath}
      conflictData={conflictData}
      loading={loading}
      isMerging={isMerging}
      onResolve={onResolveConflict}
      onCancel={onCancelarConflicto}
      onAbortMerge={onAbortMerge}
    />
  ) : selectedFile ? (
    <div className="flex h-full min-w-0 flex-1 flex-col">
      <div className="flex h-8 shrink-0 items-center justify-between border-b border-outline-variant bg-surface-container px-3 text-code-sm sm:px-4">
        <span className="truncate font-mono text-on-surface-variant">{selectedFile.path}</span>
        <button
          type="button"
          onClick={onCerrarDiff}
          className="ml-2 shrink-0 text-code-sm text-primary hover:underline"
        >
          Cerrar diff
        </button>
      </div>
      <DiffViewer diff={currentDiff} filePath={selectedFile.path} isStaged={selectedFile.staged} />
    </div>
  ) : (
    <div className="flex h-full flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-on-surface-variant">
      <FileDiff className="w-7 h-7 text-outline" aria-hidden />
      <p className="text-label-md text-on-surface">Selecciona un archivo para ver su diff</p>
      <p className="text-code-sm text-on-surface-variant/70 max-w-xs">
        Prepara cambios y confirma el commit desde el panel de la izquierda.
      </p>
    </div>
  );

  return (
    <div data-testid="vista-cambios" className="flex flex-1 min-h-0 min-w-0 overflow-hidden">
      <div className="hidden lg:flex flex-1 min-h-0 min-w-0 overflow-hidden">
        <div className="w-[340px] xl:w-[380px] shrink-0 h-full min-h-0 border-r border-outline-variant">
          <StagingPanel {...stagingProps} className="border-l-0" />
        </div>
        <div className="flex flex-1 min-h-0 min-w-0 overflow-hidden">{visor}</div>
      </div>

      <div className="flex flex-1 min-h-0 min-w-0 flex-col overflow-hidden lg:hidden">
        {tieneVisor ? (
          visor
        ) : (
          <StagingPanel {...stagingProps} className="border-l-0" />
        )}
      </div>
    </div>
  );
}

function VistaForjas({
  selectedRepo,
  ramaActual,
  branches,
  onError,
  onExito,
  onCheckoutHecho,
}: {
  selectedRepo?: string | null;
  ramaActual: string;
  branches: GitBranch[];
  onError: (mensaje: string) => void;
  onExito: (mensaje: string) => void;
  onCheckoutHecho: () => void;
}) {
  if (!selectedRepo) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-code-sm text-on-surface-variant">
        Selecciona un repositorio para consultar PRs / MRs.
      </div>
    );
  }

  return (
    <div data-testid="vista-forjas" className="flex flex-1 min-h-0 min-w-0 flex-col overflow-hidden">
      <div className="h-10 shrink-0 bg-surface-container-low border-b border-outline-variant px-4 flex items-center gap-2">
        <GitPullRequest className="w-4 h-4 text-secondary shrink-0" aria-hidden />
        <span className="text-label-caps text-on-surface-variant">PRs y MRs del origin</span>
      </div>
      <ContenidoForjas
        repoPath={selectedRepo}
        ramaActual={ramaActual}
        ramas={branches}
        onError={onError}
        onExito={onExito}
        onCheckoutHecho={onCheckoutHecho}
      />
    </div>
  );
}
