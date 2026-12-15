// Utilidades puras para truncar listas de chips de ramas/tags y nombres largos de referencias.

export interface ResultadoChipsTruncados<T> {
  visibles: T[];
  ocultos: T[];
  restantes: number;
}

/**
 * Divide una lista de chips en elementos visibles y ocultos según un máximo.
 * Cuando hay elementos ocultos, `restantes` indica el número para el chip "+N".
 */
export function truncarListaChips<T>(
  items: readonly T[],
  maximo: number,
): ResultadoChipsTruncados<T> {
  const limite = Math.max(0, Math.floor(maximo));
  if (items.length <= limite) {
    return {
      visibles: [...items],
      ocultos: [],
      restantes: 0,
    };
  }
  const visibles = items.slice(0, limite);
  const ocultos = items.slice(limite);
  return {
    visibles,
    ocultos,
    restantes: ocultos.length,
  };
}

/**
 * Acorta nombres largos de ramas/remotos preservando el contexto clave.
 * Si el nombre contiene `/` o supera el umbral, usa elipsis en medio para conservar
 * el prefijo (p. ej. `origin/` o `feature/`) y el tramo final distintivo.
 */
export function truncarNombreRama(nombre: string, maxCaracteres = 26): string {
  const limite = Math.max(4, Math.floor(maxCaracteres));
  if (nombre.length <= limite) return nombre;

  if (limite <= 7) {
    return `${nombre.slice(0, limite - 1)}…`;
  }

  const disponible = limite - 1;
  const barra = nombre.indexOf('/');
  if (barra > 0 && barra < Math.floor(disponible * 0.6)) {
    const inicio = Math.min(barra + 4, Math.ceil(disponible * 0.55));
    const fin = disponible - inicio;
    if (fin >= 3) {
      return `${nombre.slice(0, inicio)}…${nombre.slice(-fin)}`;
    }
  }

  const inicio = Math.ceil(disponible * 0.55);
  const fin = disponible - inicio;
  return `${nombre.slice(0, inicio)}…${nombre.slice(-fin)}`;
}
