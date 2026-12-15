// Estado persistente y reglas responsivas para los paneles laterales (ramas y staging).

export const CLAVE_ESTADO_PANELES = 'abyssan.paneles.v1';
export const UMBRAL_DRAWER_PX = 1280;

export interface EstadoPanelesPersistido {
  izquierdoPlegado: boolean;
  derechoPlegado: boolean;
}

export type TipoPanelLateral = 'izquierdo' | 'derecho';

export const ESTADO_PANELES_INICIAL: EstadoPanelesPersistido = {
  izquierdoPlegado: false,
  derechoPlegado: false,
};

type StorageLectura = Pick<Storage, 'getItem'>;
type StorageEscritura = Pick<Storage, 'setItem'>;

function storageSeguro(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Determina si los paneles laterales deben comportarse como cajones (drawer). */
export function esModoDrawer(anchoViewport: number): boolean {
  return anchoViewport < UMBRAL_DRAWER_PX;
}

/** Lee el estado plegado de los paneles desde localStorage con respaldo seguro. */
export function leerEstadoPaneles(storage?: StorageLectura | null): EstadoPanelesPersistido {
  const origen = storage === undefined ? storageSeguro() : storage;
  if (!origen) return { ...ESTADO_PANELES_INICIAL };

  try {
    const crudo = origen.getItem(CLAVE_ESTADO_PANELES);
    if (!crudo) return { ...ESTADO_PANELES_INICIAL };
    const datos: unknown = JSON.parse(crudo);
    if (!datos || typeof datos !== 'object') return { ...ESTADO_PANELES_INICIAL };
    const registro = datos as Record<string, unknown>;
    return {
      izquierdoPlegado: registro.izquierdoPlegado === true,
      derechoPlegado: registro.derechoPlegado === true,
    };
  } catch {
    return { ...ESTADO_PANELES_INICIAL };
  }
}

/** Persiste el estado plegado de los paneles en localStorage sin propagar errores de cuota. */
export function guardarEstadoPaneles(
  estado: EstadoPanelesPersistido,
  storage?: StorageEscritura | null,
): void {
  const destino = storage === undefined ? storageSeguro() : storage;
  if (!destino) return;
  try {
    destino.setItem(CLAVE_ESTADO_PANELES, JSON.stringify(estado));
  } catch {
    // Ignorar errores de cuota o modo privado
  }
}

/** Devuelve un nuevo estado alternando el panel indicado sin mutar el original. */
export function alternarPanel(
  estado: EstadoPanelesPersistido,
  panel: TipoPanelLateral,
): EstadoPanelesPersistido {
  if (panel === 'izquierdo') {
    return { ...estado, izquierdoPlegado: !estado.izquierdoPlegado };
  }
  return { ...estado, derechoPlegado: !estado.derechoPlegado };
}
