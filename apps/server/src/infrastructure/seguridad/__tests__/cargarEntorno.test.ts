import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  formatearMensajeFaltaProjectsRoot,
  obtenerRutaEnvMonorepo,
  validarProjectsRootArranque,
} from '../cargarEntorno.js';

describe('cargarEntorno — validación y mensajes de PROJECTS_ROOT en el arranque', () => {
  const temporales: string[] = [];

  afterEach(() => {
    for (const dir of temporales.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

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

  it('rechaza PROJECTS_ROOT vacío o ausente con mensaje claro', () => {
    const vacio = validarProjectsRootArranque('   ');
    expect(vacio.valido).toBe(false);
    if (!vacio.valido) {
      expect(vacio.mensaje).toContain('PROJECTS_ROOT no está configurado');
    }

    const ausente = validarProjectsRootArranque(undefined);
    expect(ausente.valido).toBe(false);
  });

  it('rechaza PROJECTS_ROOT si la ruta no existe', () => {
    const base = fs.mkdtempSync(path.join(os.tmpdir(), 'abyssan-root-inexistente-'));
    temporales.push(base);
    const inexistente = path.join(base, 'no-existe');

    const resultado = validarProjectsRootArranque(inexistente);
    expect(resultado.valido).toBe(false);
    if (!resultado.valido) {
      expect(resultado.mensaje).toContain('PROJECTS_ROOT no existe');
      expect(resultado.mensaje).toContain(path.resolve(inexistente));
    }
  });

  it('rechaza PROJECTS_ROOT si la ruta apunta a un archivo y no a un directorio', () => {
    const base = fs.mkdtempSync(path.join(os.tmpdir(), 'abyssan-root-archivo-'));
    temporales.push(base);
    const archivo = path.join(base, 'no-es-carpeta.txt');
    fs.writeFileSync(archivo, 'hola', 'utf8');

    const resultado = validarProjectsRootArranque(archivo);
    expect(resultado.valido).toBe(false);
    if (!resultado.valido) {
      expect(resultado.mensaje).toContain('debe ser un directorio');
      expect(resultado.mensaje).toContain(path.resolve(archivo));
    }
  });

  it('acepta PROJECTS_ROOT cuando existe y es un directorio', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'abyssan-root-valido-'));
    temporales.push(dir);

    const resultado = validarProjectsRootArranque(dir);
    expect(resultado).toEqual({ valido: true, ruta: path.resolve(dir) });
  });
});
