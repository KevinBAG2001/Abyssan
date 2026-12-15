import { describe, expect, it } from 'vitest';
import { truncarListaChips, truncarNombreRama } from '../formato-ramas';

describe('truncarListaChips', () => {
  it('devuelve todos los elementos cuando no supera el máximo', () => {
    const res = truncarListaChips(['main', 'dev'], 3);
    expect(res).toEqual({
      visibles: ['main', 'dev'],
      ocultos: [],
      restantes: 0,
    });
  });

  it('recorta al máximo y calcula ocultos y restantes para "+N"', () => {
    const res = truncarListaChips(['main', 'feature/pagos', 'fix/a', 'release/1.0'], 2);
    expect(res.visibles).toEqual(['main', 'feature/pagos']);
    expect(res.ocultos).toEqual(['fix/a', 'release/1.0']);
    expect(res.restantes).toBe(2);
  });

  it('maneja lista vacía y máximo cero de forma segura', () => {
    expect(truncarListaChips([], 2)).toEqual({ visibles: [], ocultos: [], restantes: 0 });
    expect(truncarListaChips(['main', 'dev'], 0)).toEqual({
      visibles: [],
      ocultos: ['main', 'dev'],
      restantes: 2,
    });
  });
});

describe('truncarNombreRama', () => {
  it('mantiene sin cambios nombres dentro del límite', () => {
    expect(truncarNombreRama('main', 26)).toBe('main');
    expect(truncarNombreRama('feature/pagos', 26)).toBe('feature/pagos');
  });

  it('aplica elipsis en medio para ramas largas conservando prefijo y sufijo', () => {
    const larga = 'origin/dependabot/npm_and_yarn/dev/npm-minor-patch-48f6051641';
    const truncada = truncarNombreRama(larga, 26);
    expect(truncada.length).toBeLessThanOrEqual(26);
    expect(truncada).toContain('…');
    expect(truncada.startsWith('origin/')).toBe(true);
    expect(truncada.endsWith('48f6051641')).toBe(true);
  });

  it('trunca nombres largos sin barras respetando el máximo', () => {
    const larga = 'rama-extremadamente-larga-sin-barras-identificador-final';
    const truncada = truncarNombreRama(larga, 20);
    expect(truncada.length).toBeLessThanOrEqual(20);
    expect(truncada).toContain('…');
    expect(truncada.endsWith('final')).toBe(true);
  });
});
