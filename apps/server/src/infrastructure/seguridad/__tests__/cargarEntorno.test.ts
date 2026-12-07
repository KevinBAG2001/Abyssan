import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  formatearMensajeFaltaProjectsRoot,
  obtenerRutaEnvMonorepo,
} from '../cargarEntorno.js';

describe('cargarEntorno — mensaje de arranque sin PROJECTS_ROOT', () => {
  it('resuelve la ruta esperada de .env en la raíz del monorepo', () => {
    const rutaEnv = obtenerRutaEnvMonorepo();
    expect(path.basename(rutaEnv)).toBe('.env');
    expect(fs.existsSync(path.join(path.dirname(rutaEnv), 'pnpm-workspace.yaml'))).toBe(true);
  });

  it('incluye la ruta exacta del .env y ejemplos para Linux y Windows', () => {
    const rutaEnv = obtenerRutaEnvMonorepo();
    const mensaje = formatearMensajeFaltaProjectsRoot(rutaEnv);

    expect(mensaje).toContain('PROJECTS_ROOT no está configurado');
    expect(mensaje).toContain(rutaEnv);
    expect(mensaje).toContain('raíz del monorepo');
    expect(mensaje).toContain('Linux/macOS: PROJECTS_ROOT=/home/usuario/proyectos');
    expect(mensaje).toContain('Windows:     PROJECTS_ROOT=C:\\Users\\usuario\\proyectos');
  });
});
