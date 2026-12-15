import { describe, expect, it } from 'vitest';
import { formatearFechaCompleta, formatearFechaRelativa } from '../fecha-relativa';

const AHORA = new Date('2026-12-15T12:00:00.000Z').getTime();

function hace(ms: number): string {
  return new Date(AHORA - ms).toISOString();
}

describe('formatearFechaRelativa', () => {
  it('devuelve guion largo ante fechas vacías o inválidas', () => {
    expect(formatearFechaRelativa('', AHORA)).toBe('—');
    expect(formatearFechaRelativa(null, AHORA)).toBe('—');
    expect(formatearFechaRelativa('no-es-fecha', AHORA)).toBe('—');
  });

  it('muestra "ahora" para diferencias menores a 45 segundos', () => {
    expect(formatearFechaRelativa(hace(0), AHORA)).toBe('ahora');
    expect(formatearFechaRelativa(hace(30_000), AHORA)).toBe('ahora');
  });

  it('formatea minutos, horas y días en una sola línea', () => {
    expect(formatearFechaRelativa(hace(5 * 60_000), AHORA)).toBe('hace 5 min');
    expect(formatearFechaRelativa(hace(2 * 3_600_000), AHORA)).toBe('hace 2 h');
    expect(formatearFechaRelativa(hace(3 * 86_400_000), AHORA)).toBe('hace 3 d');
  });

  it('formatea semanas, meses (singular y plural) y años (singular y plural)', () => {
    expect(formatearFechaRelativa(hace(14 * 86_400_000), AHORA)).toBe('hace 2 sem');
    expect(formatearFechaRelativa(hace(35 * 86_400_000), AHORA)).toBe('hace 1 mes');
    expect(formatearFechaRelativa(hace(95 * 86_400_000), AHORA)).toBe('hace 3 meses');
    expect(formatearFechaRelativa(hace(400 * 86_400_000), AHORA)).toBe('hace 1 año');
    expect(formatearFechaRelativa(hace(800 * 86_400_000), AHORA)).toBe('hace 2 años');
  });

  it('tolera fechas ligeramente en el futuro y futuras lejanas sin textos negativos', () => {
    expect(formatearFechaRelativa(new Date(AHORA + 15_000).toISOString(), AHORA)).toBe('ahora');
    const futura = formatearFechaRelativa(new Date(AHORA + 10 * 86_400_000).toISOString(), AHORA);
    expect(futura).not.toContain('-');
    expect(futura.length).toBeGreaterThan(2);
  });
});

describe('formatearFechaCompleta', () => {
  it('formatea fecha y hora completas y devuelve vacío si es inválida', () => {
    const completa = formatearFechaCompleta('2026-12-15T12:00:00.000Z');
    expect(completa).toContain('2026');
    expect(formatearFechaCompleta('invalida')).toBe('');
    expect(formatearFechaCompleta(undefined)).toBe('');
  });
});
