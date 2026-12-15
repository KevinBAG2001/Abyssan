import { AlertTriangle, RefreshCw } from 'lucide-react';
import { ModalErrorConexion } from '../ModalErrorConexion';
import { ModalIdentidadGit } from '../ModalIdentidadGit';
import { ModalSesionInstancia } from '../ModalSesionInstancia';
import { PanelExplicacion } from '../PanelExplicacion';
import { PanelTimeline } from '../PanelTimeline';
import { ToastNotificacion } from './ToastNotificacion';
import { Dialogo } from '../ui/dialogo';
import { ModalEncabezado } from '../ui/modal-encabezado';
import { ui } from '../../lib/diseno';
import { cn } from '../../lib/utils';
import type { EntradaJournal, TipoOperacionJournal } from '../../domain/models/GitModels';

type ExplicacionVisible = {
  tipo: TipoOperacionJournal;
  comandoGit?: string;
};

type CapasEstadoAppProps = {
  toast: { message: string; type: 'success' | 'error' } | null;
  requiereToken: boolean;
  errorConexion: string | null;
  errorServidor?: string | null;
  apiUrl: string;
  sesionLista: boolean;
  sesionCargando: boolean;
  sesionError: string | null;
  onAbrirSesion: (token?: string) => Promise<boolean>;
  onReintentarConexion: () => Promise<void>;
  explicacion: ExplicacionVisible | null;
  onCerrarExplicacion: () => void;
  timelineAbierta: boolean;
  journal: EntradaJournal[];
  loading: boolean;
  onCerrarTimeline: () => void;
  onDeshacer: (id: string) => void;
  identidadAbierta: boolean;
  repoPath: string | null;
  onCerrarIdentidad: () => void;
  onIdentidadGuardada: () => void;
  onError: (mensaje: string) => void;
};

export function CapasEstadoApp({
  toast,
  requiereToken,
  errorConexion,
  errorServidor = null,
  apiUrl,
  sesionLista,
  sesionCargando,
  sesionError,
  onAbrirSesion,
  onReintentarConexion,
  explicacion,
  onCerrarExplicacion,
  timelineAbierta,
  journal,
  loading,
  onCerrarTimeline,
  onDeshacer,
  identidadAbierta,
  repoPath,
  onCerrarIdentidad,
  onIdentidadGuardada,
  onError,
}: CapasEstadoAppProps) {
  return (
    <>
      {toast ? <ToastNotificacion mensaje={toast.message} tipo={toast.type} /> : null}

      {errorConexion && !sesionLista ? (
        <ModalErrorConexion
          apiUrl={apiUrl}
          mensaje={errorConexion}
          cargando={sesionCargando}
          onReintentar={onReintentarConexion}
        />
      ) : null}

      {errorServidor && !sesionLista && !errorConexion && !requiereToken ? (
        <Dialogo onCerrar={() => undefined} labelledBy="titulo-error-servidor" ancho="md">
          <ModalEncabezado
            id="titulo-error-servidor"
            titulo="Error del servidor de Abyssan"
            subtitulo="El API devolvió un error inesperado"
            icono={<AlertTriangle className="w-4 h-4 text-error" />}
          />
          <div className="px-5 py-4 space-y-4">
            <p className="text-code-sm text-on-surface leading-relaxed">{errorServidor}</p>
            <p className="text-code-sm text-on-surface-variant">
              El servidor respondió pero no pudo completar la solicitud. Revisa los registros del API e
              inténtalo de nuevo.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                className={ui.btnPrimario}
                disabled={sesionCargando}
                onClick={() => void onReintentarConexion()}
              >
                <RefreshCw className={cn('w-3.5 h-3.5', sesionCargando && 'animate-spin')} />
                {sesionCargando ? 'Reintentando…' : 'Reintentar'}
              </button>
            </div>
          </div>
        </Dialogo>
      ) : null}

      {requiereToken && !sesionLista && !errorConexion ? (
        <ModalSesionInstancia error={sesionError} cargando={sesionCargando} onAbrir={onAbrirSesion} />
      ) : null}

      {sesionCargando && !sesionLista && !requiereToken && !errorConexion && !errorServidor ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-void/40">
          <p className="text-code-sm text-on-surface-variant">Abriendo sesión…</p>
        </div>
      ) : null}

      {explicacion ? (
        <PanelExplicacion
          tipo={explicacion.tipo}
          comandoGit={explicacion.comandoGit}
          onCerrar={onCerrarExplicacion}
        />
      ) : null}

      {timelineAbierta ? (
        <PanelTimeline
          entradas={journal}
          loading={loading}
          onCerrar={onCerrarTimeline}
          onDeshacer={onDeshacer}
        />
      ) : null}

      {identidadAbierta && repoPath ? (
        <ModalIdentidadGit
          repoPath={repoPath}
          onClose={onCerrarIdentidad}
          onGuardado={onIdentidadGuardada}
          onError={onError}
        />
      ) : null}
    </>
  );
}
