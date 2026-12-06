import React from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { Dialogo } from './ui/dialogo';
import { ModalEncabezado } from './ui/modal-encabezado';
import { ui } from '../lib/diseno';
import { cn } from '../lib/utils';

type ModalErrorConexionProps = {
  apiUrl: string;
  mensaje: string;
  cargando?: boolean;
  onReintentar: () => Promise<void> | void;
};

export const ModalErrorConexion: React.FC<ModalErrorConexionProps> = ({
  apiUrl,
  mensaje,
  cargando = false,
  onReintentar,
}) => {
  const esErrorRedGenerico = mensaje.includes('No se pudo conectar con el servidor de Abyssan');

  return (
    <Dialogo onCerrar={() => undefined} labelledBy="titulo-error-conexion" ancho="md">
      <ModalEncabezado
        id="titulo-error-conexion"
        titulo="Servidor de Abyssan inaccesible"
        subtitulo="No se pudo establecer conexión con el API"
        icono={<WifiOff className="w-4 h-4 text-primary" />}
      />
      <div className="px-5 py-4 space-y-4">
        <p className="text-code-sm text-on-surface leading-relaxed">
          {esErrorRedGenerico ? (
            <>
              No se pudo conectar con el servidor de Abyssan en{' '}
              <span className="font-mono text-secondary break-words">{apiUrl}</span>. Verifica que el
              API esté corriendo (<code className="font-mono text-on-surface">pnpm dev:server</code>
              ) y que <code className="font-mono text-on-surface">PROJECTS_ROOT</code> esté definido
              en <code className="font-mono text-on-surface">.env</code>.
            </>
          ) : (
            mensaje
          )}
        </p>

        <div className={cn(ui.panelInset, 'px-3 py-2.5 text-code-sm text-on-surface-variant space-y-1')}>
          <p className="text-label-caps text-on-surface-variant">Comprobaciones rápidas</p>
          <p>
            1. Inicia el servidor desde la raíz del monorepo con{' '}
            <code className="font-mono text-secondary">pnpm dev:server</code>.
          </p>
          <p>
            2. Revisa que <code className="font-mono text-secondary">PROJECTS_ROOT</code> apunte a
            una carpeta existente en <code className="font-mono text-on-surface">.env</code>.
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            className={ui.btnPrimario}
            disabled={cargando}
            onClick={() => void onReintentar()}
          >
            <RefreshCw className={cn('w-3.5 h-3.5', cargando && 'animate-spin')} />
            {cargando ? 'Reintentando…' : 'Reintentar'}
          </button>
        </div>
      </div>
    </Dialogo>
  );
};
