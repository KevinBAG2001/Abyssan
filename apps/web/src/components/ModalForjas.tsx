import React, { useState } from 'react';
import { GitPullRequest } from 'lucide-react';
import { GitBranch } from '../types/git';
import { ContenidoForjas } from './ContenidoForjas';
import { ModalCapa } from './ui/modal-capa';
import { ModalEncabezado } from './ui/modal-encabezado';

interface ModalForjasProps {
  repoPath: string;
  ramaActual: string;
  ramas: GitBranch[];
  onClose: () => void;
  onError: (mensaje: string) => void;
  onExito: (mensaje: string) => void;
  onCheckoutHecho: () => void;
}

export const ModalForjas: React.FC<ModalForjasProps> = ({
  repoPath,
  ramaActual,
  ramas,
  onClose,
  onError,
  onExito,
  onCheckoutHecho,
}) => {
  const [proveedor, setProveedor] = useState<'github' | 'gitlab' | null>(null);
  const etiqueta = proveedor === 'gitlab' ? 'MRs' : 'PRs';

  return (
    <ModalCapa
      ancho="wide"
      onCerrar={onClose}
      labelledBy="titulo-forjas"
      className="bg-surface-container select-none max-h-[85vh] flex flex-col"
    >
      <ModalEncabezado
        id="titulo-forjas"
        titulo={`Forjas — ${etiqueta} del origin`}
        subtitulo="OAuth, listado y creación de solicitudes"
        icono={<GitPullRequest className="w-4 h-4 text-secondary" />}
        onCerrar={onClose}
      />

      <ContenidoForjas
        repoPath={repoPath}
        ramaActual={ramaActual}
        ramas={ramas}
        onClose={onClose}
        onError={onError}
        onExito={onExito}
        onCheckoutHecho={onCheckoutHecho}
        onProveedorDetectado={setProveedor}
      />
    </ModalCapa>
  );
};
