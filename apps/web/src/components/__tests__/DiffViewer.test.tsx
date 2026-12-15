import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { DiffViewer } from '../DiffViewer';

describe('DiffViewer con tema Shiki abyssan-dark', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: true,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('resalta código con la paleta oficial sin verde y mantiene adiciones en azul y borrados en rojo', async () => {
    const diff = [
      'diff --git a/demo.ts b/demo.ts',
      '@@ -1,2 +1,2 @@',
      '-const antiguo = "verde";',
      '+const nuevo = "azul";',
    ].join('\n');

    const { container } = render(<DiffViewer diff={diff} filePath="demo.ts" isStaged />);

    expect(screen.getByText('demo.ts')).toBeTruthy();

    await waitFor(
      () => {
        const spans = container.querySelectorAll('code span[style]');
        expect(spans.length).toBeGreaterThan(0);
      },
      { timeout: 10000 }
    );

    const estilos = Array.from(container.querySelectorAll('code span[style]')).map((el) =>
      (el.getAttribute('style') || '').toLowerCase()
    );
    expect(estilos.some((s) => s.includes('#10b981') || s.includes('#34d399') || s.includes('#7ee787'))).toBe(false);
    expect(estilos.some((s) => s.includes('#d8b4fe') || s.includes('#a8c5ff'))).toBe(true);

    const filaAdicion = container.querySelector('.bg-secondary-container\\/15');
    const filaBorrado = container.querySelector('.bg-error-container\\/35');
    expect(filaAdicion).not.toBeNull();
    expect(filaBorrado).not.toBeNull();
  }, 15000);
});
