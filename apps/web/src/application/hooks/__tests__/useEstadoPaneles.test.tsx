import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useEstadoPaneles } from '../useEstadoPaneles';
import { CLAVE_ESTADO_PANELES } from '../../../lib/estado-paneles';

function fijarAncho(ancho: number) {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: ancho,
  });
  window.dispatchEvent(new Event('resize'));
}

function ProbadorPaneles() {
  const p = useEstadoPaneles();
  return (
    <div>
      <span data-testid="modo">{p.modoDrawer ? 'drawer' : 'desktop'}</span>
      <span data-testid="izq">{String(p.izquierdoVisible)}</span>
      <span data-testid="der">{String(p.derechoVisible)}</span>
      <button type="button" onClick={p.alternarIzquierdo}>
        Toggle Izq
      </button>
      <button type="button" onClick={p.alternarDerecho}>
        Toggle Der
      </button>
    </div>
  );
}

describe('useEstadoPaneles', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(cleanup);

  it('persiste el estado plegado en localStorage en escritorio (>= 1280 px)', () => {
    fijarAncho(1366);
    const { unmount } = render(<ProbadorPaneles />);
    expect(screen.getByTestId('modo').textContent).toBe('desktop');
    expect(screen.getByTestId('izq').textContent).toBe('true');
    expect(screen.getByTestId('der').textContent).toBe('true');

    fireEvent.click(screen.getByText('Toggle Izq'));
    expect(screen.getByTestId('izq').textContent).toBe('false');
    expect(JSON.parse(window.localStorage.getItem(CLAVE_ESTADO_PANELES) ?? '{}')).toEqual({
      izquierdoPlegado: true,
      derechoPlegado: false,
    });

    unmount();
    render(<ProbadorPaneles />);
    expect(screen.getByTestId('izq').textContent).toBe('false');
    expect(screen.getByTestId('der').textContent).toBe('true');
  });

  it('pasa a modo drawer por debajo de 1280 px y cierra con Escape', () => {
    fijarAncho(1024);
    render(<ProbadorPaneles />);
    expect(screen.getByTestId('modo').textContent).toBe('drawer');
    expect(screen.getByTestId('izq').textContent).toBe('false');
    expect(screen.getByTestId('der').textContent).toBe('false');

    fireEvent.click(screen.getByText('Toggle Izq'));
    expect(screen.getByTestId('izq').textContent).toBe('true');

    // Al abrir el derecho se cierra el izquierdo (un drawer a la vez)
    fireEvent.click(screen.getByText('Toggle Der'));
    expect(screen.getByTestId('izq').textContent).toBe('false');
    expect(screen.getByTestId('der').textContent).toBe('true');

    // Escape cierra el drawer abierto
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(screen.getByTestId('der').textContent).toBe('false');
  });
});
