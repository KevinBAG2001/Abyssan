import { test, expect, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const VIEWPORTS = [
  { width: 393, height: 852, minMensajePx: 140 },
  { width: 768, height: 1024, minMensajePx: 220 },
  { width: 1024, height: 768, minMensajePx: 260 },
  { width: 1280, height: 800, minMensajePx: 260 },
  { width: 1366, height: 768, minMensajePx: 260 },
  { width: 1920, height: 1080, minMensajePx: 320 },
] as const;

function projectsRoot(): string {
  const root = process.env.PROJECTS_ROOT;
  if (!root) throw new Error('PROJECTS_ROOT debe estar definido para e2e responsivo');
  return root;
}

function rutaDemo(): string {
  const nombre = process.env.DEMO_REPO ?? 'abyssan-demo';
  return join(projectsRoot(), nombre);
}

async function seleccionarDemo(page: Page) {
  await page.goto('/');
  await page.waitForSelector('#selector-repo', { timeout: 30_000 });
  const ruta = rutaDemo();
  if (!existsSync(ruta)) {
    throw new Error(`No existe el repo demo en ${ruta}. Ejecuta pnpm demo:repo antes.`);
  }
  const valor = await page.locator('#selector-repo').inputValue();
  if (valor !== ruta) {
    await page.selectOption('#selector-repo', ruta);
  }
  await page.locator('[data-testid="commit-mensaje"]').first().waitFor({
    state: 'visible',
    timeout: 15_000,
  });
  await page.waitForTimeout(300);
}

async function metricasLayout(page: Page) {
  return page.evaluate(() => {
    const W = window.innerWidth;
    const docOverflow = document.documentElement.scrollWidth - W;

    const detectarSolapes = (contenedor: Element | null, selectorItems: string) => {
      if (!contenedor) return { solapes: [] as string[], desbordes: [] as string[] };
      const contRect = contenedor.getBoundingClientRect();
      const items = [...contenedor.querySelectorAll(selectorItems)]
        .map((el) => ({
          el,
          rect: el.getBoundingClientRect(),
          texto:
            el.getAttribute('aria-label') ||
            el.getAttribute('title') ||
            el.getAttribute('id') ||
            el.textContent?.trim().slice(0, 24) ||
            el.tagName,
        }))
        .filter(({ rect }) => rect.width > 1 && rect.height > 1);

      const solapes: string[] = [];
      const desbordes: string[] = [];

      for (const item of items) {
        if (item.rect.left < contRect.left - 2 || item.rect.right > contRect.right + 2) {
          desbordes.push(`${item.texto} (${Math.round(item.rect.left)}..${Math.round(item.rect.right)} vs ${Math.round(contRect.left)}..${Math.round(contRect.right)})`);
        }
      }

      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i];
          const b = items[j];
          if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
          const overlapX = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
          const overlapY = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
          if (overlapX > 1 && overlapY > 1) {
            solapes.push(`${a.texto} <-> ${b.texto}`);
          }
        }
      }
      return { solapes, desbordes };
    };

    const header = document.querySelector('header[data-testid="abyssan-header"]');
    const barraHeader = detectarSolapes(header, 'button, select');

    const barraGrafo = document.querySelector('[data-testid="barra-superior-grafo"]');
    const colisionesGrafo = detectarSolapes(barraGrafo, 'input, button, [data-testid="chips-ramas-mas"]');

    const main = [...document.querySelectorAll('main[data-testid="abyssan-main"]')].find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    const mainRect = main?.getBoundingClientRect();
    const mainVisibleW =
      mainRect && mainRect.width > 0
        ? Math.max(0, Math.min(mainRect.right, W) - Math.max(mainRect.left, 0))
        : 0;
    const mainH = mainRect?.height ?? 0;

    const sel = document.querySelector('#selector-repo');
    const selRect = sel?.getBoundingClientRect();
    let selectorTapable = false;
    if (selRect && selRect.width > 0 && selRect.height > 0) {
      const cx = selRect.left + selRect.width / 2;
      const cy = selRect.top + selRect.height / 2;
      const top = document.elementFromPoint(cx, cy);
      selectorTapable = top === sel || Boolean(sel?.contains(top ?? null));
    }

    const colMensajeHeader = document.querySelector('[data-testid="columna-mensaje-header"]');
    const colMensajeFila = document.querySelector('[data-testid="commit-mensaje"]');
    const colMensajeHeaderW = Math.round(colMensajeHeader?.getBoundingClientRect().width ?? 0);
    const colMensajeFilaW = Math.round(colMensajeFila?.getBoundingClientRect().width ?? 0);

    const fechasVisibles = [...document.querySelectorAll('[data-testid="commit-fecha"]')]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0);
    const maxAltoFecha = fechasVisibles.reduce((max, r) => Math.max(max, Math.round(r.height)), 0);

    return {
      docOverflow,
      solapesHeader: barraHeader.solapes,
      desbordesHeader: barraHeader.desbordes,
      solapesBarraGrafo: colisionesGrafo.solapes,
      desbordesBarraGrafo: colisionesGrafo.desbordes,
      mainVisibleW: Math.round(mainVisibleW),
      mainH: Math.round(mainH),
      selectorW: Math.round(selRect?.width ?? 0),
      selectorH: Math.round(selRect?.height ?? 0),
      selectorTapable,
      colMensajeHeaderW,
      colMensajeFilaW,
      maxAltoFecha,
    };
  });
}

test.describe('layout responsivo con repo demo', () => {
  for (const vp of VIEWPORTS) {
    test(`viewport ${vp.width}x${vp.height}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      if (vp.width < 1024) {
        await page.context().addInitScript(() => {
          Object.defineProperty(window.navigator, 'maxTouchPoints', { get: () => 5 });
        });
      }
      await seleccionarDemo(page);
      const m = await metricasLayout(page);

      expect(m.docOverflow, 'sin desborde horizontal de página').toBeLessThanOrEqual(1);
      expect(m.solapesHeader, 'sin elementos solapados en la barra superior').toEqual([]);
      expect(m.desbordesHeader, 'sin controles fuera de la barra superior').toEqual([]);
      expect(m.solapesBarraGrafo, 'sin elementos solapados en la barra del grafo').toEqual([]);
      expect(m.desbordesBarraGrafo, 'sin controles fuera de la barra del grafo').toEqual([]);
      expect(m.mainVisibleW, 'ancho visible del panel central').toBeGreaterThanOrEqual(280);
      expect(m.mainH, 'altura del panel central').toBeGreaterThan(120);
      expect(m.colMensajeHeaderW, 'ancho mínimo de encabezado de mensaje de commit').toBeGreaterThanOrEqual(
        vp.minMensajePx,
      );
      expect(m.colMensajeFilaW, 'ancho mínimo de columna de mensaje de commit').toBeGreaterThanOrEqual(
        vp.minMensajePx,
      );
      if (m.maxAltoFecha > 0) {
        expect(m.maxAltoFecha, 'la fecha relativa debe mantenerse en una sola línea').toBeLessThanOrEqual(24);
      }
      expect(m.selectorW, 'selector de repo visible').toBeGreaterThan(32);
      expect(m.selectorH, 'selector de repo visible').toBeGreaterThan(20);
      expect(m.selectorTapable, 'selector no tapado por otros elementos').toBe(true);

      const push = page.getByRole('button', { name: 'Push' });
      await expect(push).toBeVisible();
      const masAcciones = page.getByTestId('btn-mas-acciones');
      await expect(masAcciones).toBeVisible();
    });
  }

  test('en 1024×768 los paneles operan como cajones que cierran con Esc y clic fuera', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await seleccionarDemo(page);

    await expect(page.getByTestId('panel-ramas')).toHaveCount(0);
    await expect(page.getByTestId('panel-staging')).toHaveCount(0);

    // Abrir cajón izquierdo y cerrar con Escape
    await page.getByTestId('btn-toggle-ramas').click();
    await expect(page.getByTestId('drawer-ramas')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('drawer-ramas')).toHaveCount(0);

    // Abrir cajón derecho y cerrar con clic fuera (backdrop)
    await page.getByTestId('btn-toggle-staging').click();
    await expect(page.getByTestId('drawer-staging')).toBeVisible();
    await page.getByTestId('drawer-backdrop').click({ position: { x: 40, y: 200 } });
    await expect(page.getByTestId('drawer-staging')).toHaveCount(0);
  });

  test('en 1366×768 los paneles plegables persisten su estado en localStorage', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await seleccionarDemo(page);

    await expect(page.getByTestId('panel-ramas')).toBeVisible();
    await expect(page.getByTestId('panel-staging')).toBeVisible();

    await page.getByTestId('btn-toggle-ramas').click();
    await expect(page.getByTestId('panel-ramas')).toHaveCount(0);

    await page.reload();
    await page.waitForSelector('#selector-repo', { timeout: 30_000 });
    await page.selectOption('#selector-repo', rutaDemo());
    await page.locator('[data-testid="commit-mensaje"]').first().waitFor({ state: 'visible' });

    await expect(page.getByTestId('panel-ramas')).toHaveCount(0);
    await expect(page.getByTestId('panel-staging')).toBeVisible();

    // Restaurar
    await page.getByTestId('btn-toggle-ramas').click();
    await expect(page.getByTestId('panel-ramas')).toBeVisible();
  });

  test('menú Más acciones y paleta de comandos Ctrl+K funcionan y navegan secciones', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await seleccionarDemo(page);

    // Paleta de comandos con Ctrl+K
    await page.keyboard.press('Control+k');
    const filtro = page.locator('#paleta-filtro');
    await expect(filtro).toBeVisible();
    await filtro.fill('Stash');
    await expect(page.getByRole('option', { name: /Gestor de stash/i })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(filtro).toHaveCount(0);

    // Navegación por secciones (Cambios y PRs / MRs)
    await page.getByTestId('tab-cambios').click();
    await expect(page.getByTestId('vista-cambios')).toBeVisible();
    const overflowCambios = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflowCambios).toBeLessThanOrEqual(1);

    await page.getByTestId('tab-forjas').click();
    await expect(page.getByTestId('vista-forjas')).toBeVisible();
    const overflowForjas = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflowForjas).toBeLessThanOrEqual(1);

    await page.getByTestId('tab-historia').click();
    await expect(page.getByTestId('commit-graph')).toBeVisible();

    // Menú Más acciones abre modal de Stash
    await page.getByTestId('btn-mas-acciones').click();
    await page.getByRole('menuitem', { name: 'Stash' }).click();
    const panel = page.locator('dialog[open] >> div.relative').first();
    await expect(panel).toBeVisible();
    const box = await panel.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(200);
    expect(box?.height ?? 0).toBeGreaterThan(120);
  });

  test('menú overflow abre stash en móvil', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await seleccionarDemo(page);
    await page.getByRole('button', { name: 'Más acciones' }).click();
    await page.getByRole('menuitem', { name: 'Stash' }).click();
    const panel = page.locator('dialog[open] >> div.relative').first();
    await expect(panel).toBeVisible();
    const box = await panel.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(200);
    expect(box?.height ?? 0).toBeGreaterThan(120);
  });
});
