import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ChipRama, GrupoChipsRamas, type ItemChipRama } from '../ui/chip-rama';

afterEach(cleanup);

describe('ChipRama y GrupoChipsRamas', () => {
  it('trunca nombres largos de rama y expone el nombre completo en title', () => {
    const nombreLargo = 'origin/feature/implementacion-muy-larga-de-pagos-v2';
    render(<ChipRama nombre={nombreLargo} tipo="remota" maxCaracteres={22} />);
    const chip = screen.getByTitle(nombreLargo);
    expect(chip).toBeTruthy();
    expect(chip.textContent).toContain('…');
    expect((chip.textContent ?? '').length).toBeLessThanOrEqual(22);
  });

  it('muestra el indicador +N y la lista completa en tooltip cuando supera el máximo', () => {
    const items: ItemChipRama[] = [
      { nombre: 'HEAD', tipo: 'head' },
      { nombre: 'main', tipo: 'rama' },
      { nombre: 'origin/main', tipo: 'remota' },
      { nombre: 'v0.2.0', tipo: 'tag' },
    ];
    render(<GrupoChipsRamas items={items} maxVisibles={2} />);
    const badge = screen.getByTestId('chips-ramas-mas');
    expect(badge.textContent).toContain('+2');
    expect(badge.getAttribute('title')).toBe('HEAD, main, origin/main, v0.2.0');
  });

  it('no muestra +N cuando todos los chips caben', () => {
    render(
      <GrupoChipsRamas
        items={[
          { nombre: 'main', tipo: 'rama' },
          { nombre: 'dev', tipo: 'rama' },
        ]}
        maxVisibles={2}
      />,
    );
    expect(screen.queryByTestId('chips-ramas-mas')).toBeNull();
  });
});
