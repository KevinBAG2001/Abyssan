import { CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

type ToastNotificacionProps = {
  mensaje: string;
  tipo: 'success' | 'error';
};

export function ToastNotificacion({ mensaje, tipo }: ToastNotificacionProps) {
  return (
    <div
      role="status"
      className={cn(
        'fixed top-16 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-6 z-[60] flex items-center gap-2 px-4 py-2.5 rounded-lg shadow-2xl text-code-sm font-medium border backdrop-blur-sm max-w-[min(24rem,calc(100vw-2rem))] pointer-events-none',
        tipo === 'success'
          ? 'bg-success-container/95 text-on-success-container border-secondary/60 glow-secondary-sm'
          : 'bg-error-container/95 text-on-error-container border-primary-fixed/60'
      )}
    >
      {tipo === 'success' ? (
        <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
      ) : (
        <AlertCircle className="w-4 h-4 text-error shrink-0" />
      )}
      <span>{mensaje}</span>
    </div>
  );
}
