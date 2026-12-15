import { describe, expect, it } from 'vitest';
import {
  alternarPanel,
  CLAVE_ESTADO_PANELES,
  esModoDrawer,
  ESTADO_PANELES_INICIAL,
  guardarEstadoPaneles,
  leerEstadoPaneles,
  UMBRAL_DRAWER_PX,
} from '../estado-paneles';

function crearStorageMemoria(inicial: Record<string, string> = {}) {
  const mapa = new Map<string, string>(Object.entries(inicial));
  return {
    getItem: (clave: string) => mapa.get(clave) ?? null,
    setItem: (clave: string, valor: string) => {
      mapa.set(clave, valor);
    },
    mapa,
  };
}

describe('estado-paneles', () => {
  it('determina correctamente cuándo los paneles operan en modo cajón (drawer)', () => {
    expect(esModoDrawer(393)).toBe(true);
    expect(esModoDrawer(768)).toBe(true);
    expect(esModoDrawer(1024)).toBe(true);
    expect(esModoDrawer(UMBRAL_DRAWER_PX - 1)).toBe(true);
    expect(esModoDrawer(UMBRAL_DRAWER_PX)).toBe(false);
    expect(esModoDrawer(1366)).toBe(false);
    expect(esModoDrawer(1920)).toBe(false);
  });

  it('devuelve el estado inicial si storage está vacío o corrupto', () => {
    expect(leerEstadoPaneles(crearStorageMemoria())).toEqual(ESTADO_PANELES_INICIAL);
    expect(leerEstadoPaneles(crearStorageMemoria({ [CLAVE_ESTADO_PANELES]: '{roto' }))).toEqual(
      ESTADO_PANELES_INICIAL,
    );
    expect(leerEstadoPaneles(null)).toEqual(ESTADO_PANELES_INICIAL);
  });

  it('persiste y recupera el estado plegado de ambos paneles', () => {
    const storage = crearStorageMemoria();
    const estado = { izquierdoPlegado: true, derechoPlegado: false };
    guardarEstadoPaneles(estado, storage);
    expect(leerEstadoPaneles(storage)).toEqual(estado);

    const siguiente = alternarPanel(estado, 'derecho');
    expect(siguiente).toEqual({ izquierdoPlegado: true, derechoPlegado: true });
    expect(estado.derechoPlegado).toBe(false);

    guardarEstadoPaneles(siguiente, storage);
    expect(leerEstadoPaneles(storage)).toEqual({ izquierdoPlegado: true, derechoPlegado: true });
  });
});
