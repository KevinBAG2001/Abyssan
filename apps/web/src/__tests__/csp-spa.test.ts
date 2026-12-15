import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { construirCspSpa } from '../../vite.config';

describe('CSP y fuentes locales de la SPA', () => {
  it('index.html no depende de Google Fonts ni de dominios externos de fuentes', () => {
    const rutaHtml = path.resolve(process.cwd(), 'apps/web/index.html');
    const html = fs.readFileSync(rutaHtml, 'utf8');
    expect(html).not.toContain('fonts.googleapis.com');
    expect(html).not.toContain('fonts.gstatic.com');
  });

  it('CSP de dev y preview restringen fuentes a self sin dominios externos y sin unsafe-eval', () => {
    const cspDev = construirCspSpa(true);
    const cspProd = construirCspSpa(false);

    for (const csp of [cspDev, cspProd]) {
      expect(csp).toContain("font-src 'self'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).not.toContain('fonts.googleapis.com');
      expect(csp).not.toContain('fonts.gstatic.com');
      expect(csp).not.toContain('unsafe-eval');
    }

    expect(cspDev).toContain("script-src 'self' 'unsafe-inline'");
    expect(cspDev).toContain('ws://localhost:5174');
    expect(cspProd).toContain("script-src 'self';");
    expect(cspProd).not.toContain("script-src 'self' 'unsafe-inline'");
  });
});
