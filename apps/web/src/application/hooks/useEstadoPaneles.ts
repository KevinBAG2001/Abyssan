import { useCallback, useEffect, useState } from 'react';
import {
  alternarPanel,
  esModoDrawer,
  guardarEstadoPaneles,
  leerEstadoPaneles,
  type EstadoPanelesPersistido,
  type TipoPanelLateral,
} from '../../lib/estado-paneles';

function anchoActual(): number {
  if (typeof window === 'undefined') return 1440;
  return window.innerWidth;
}

export function useEstadoPaneles() {
  const [persistido, setPersistido] = useState<EstadoPanelesPersistido>(() => leerEstadoPaneles());
  const [modoDrawer, setModoDrawer] = useState<boolean>(() => esModoDrawer(anchoActual()));
  const [drawerAbierto, setDrawerAbierto] = useState<TipoPanelLateral | null>(null);

  useEffect(() => {
    const actualizar = () => {
      const esDrawer = esModoDrawer(window.innerWidth);
      setModoDrawer(esDrawer);
      if (!esDrawer) {
        setDrawerAbierto(null);
      }
    };
    actualizar();
    window.addEventListener('resize', actualizar);
    return () => window.removeEventListener('resize', actualizar);
  }, []);

  useEffect(() => {
    if (!drawerAbierto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerAbierto(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerAbierto]);

  const alternar = useCallback(
    (panel: TipoPanelLateral) => {
      if (modoDrawer) {
        setDrawerAbierto((actual) => (actual === panel ? null : panel));
        return;
      }
      setPersistido((prev) => {
        const siguiente = alternarPanel(prev, panel);
        guardarEstadoPaneles(siguiente);
        return siguiente;
      });
    },
    [modoDrawer],
  );

  const abrirPanel = useCallback(
    (panel: TipoPanelLateral) => {
      if (modoDrawer) {
        setDrawerAbierto(panel);
        return;
      }
      setPersistido((prev) => {
        const yaAbierto = panel === 'izquierdo' ? !prev.izquierdoPlegado : !prev.derechoPlegado;
        if (yaAbierto) return prev;
        const siguiente = alternarPanel(prev, panel);
        guardarEstadoPaneles(siguiente);
        return siguiente;
      });
    },
    [modoDrawer],
  );

  const cerrarDrawers = useCallback(() => {
    setDrawerAbierto(null);
  }, []);

  return {
    modoDrawer,
    drawerAbierto,
    izquierdoPlegado: persistido.izquierdoPlegado,
    derechoPlegado: persistido.derechoPlegado,
    izquierdoVisible: modoDrawer ? drawerAbierto === 'izquierdo' : !persistido.izquierdoPlegado,
    derechoVisible: modoDrawer ? drawerAbierto === 'derecho' : !persistido.derechoPlegado,
    alternarIzquierdo: useCallback(() => alternar('izquierdo'), [alternar]),
    alternarDerecho: useCallback(() => alternar('derecho'), [alternar]),
    abrirPanel,
    cerrarDrawers,
  };
}
