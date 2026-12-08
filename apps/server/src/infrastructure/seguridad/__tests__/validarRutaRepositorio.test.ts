import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import {
  validarRutaRepositorio,
  validarRutaArchivoEnRepositorio,
  resolverRutaArchivoSegura,
  obtenerRaizProyectos,
  esRutaArchivoAbsoluta,
  validarDestinoNuevo,
  validarUrlClone,
  validarNombreRemoto,
  canonizarRuta,
  validarHashGit,
  validarRefGit,
  validarIndiceStash,
  validarTipoReset,
} from '../validarRutaRepositorio.js';
import { SimpleGitAdapter } from '../../git/SimpleGitAdapter.js';
import { InMemoryCommandLogAdapter } from '../../logging/InMemoryCommandLogAdapter.js';
import { crearSnapshotArchivos, restaurarSnapshot } from '../../deshacer/SnapshotArchivos.js';

describe('validarRutaRepositorio', () => {
  const raizOriginal = process.env.PROJECTS_ROOT;
  const raiz = path.join(os.tmpdir(), 'abyssan-proyectos-test');

  beforeEach(() => {
    process.env.PROJECTS_ROOT = raiz;
    fs.mkdirSync(raiz, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(raiz, { recursive: true, force: true });
    if (raizOriginal) {
      process.env.PROJECTS_ROOT = raizOriginal;
    } else {
      delete process.env.PROJECTS_ROOT;
    }
  });

  it('debe permitir rutas dentro de PROJECTS_ROOT', () => {
    const repo = validarRutaRepositorio(path.join(raiz, 'abyssan'));
    expect(repo).toBe(canonizarRuta(path.join(raiz, 'abyssan')));
  });

  it('debe rechazar path traversal fuera de PROJECTS_ROOT', () => {
    const fuera = path.resolve(raiz, '..', 'fuera-de-raiz');
    expect(() => validarRutaRepositorio(fuera)).toThrow('no autorizada');
  });

  it('debe rechazar rutas con .. que salen de la raíz', () => {
    expect(() => validarRutaRepositorio(path.join(raiz, '..', 'otro'))).toThrow('no autorizada');
  });

  it('rechaza un symlink cuyo destino sale de PROJECTS_ROOT', () => {
    const fuera = fs.mkdtempSync(path.join(os.tmpdir(), 'abyssan-escape-'));
    const trampa = path.join(raiz, 'trampa-symlink');
    try {
      const tipo = process.platform === 'win32' ? 'junction' : 'dir';
      fs.symlinkSync(fuera, trampa, tipo);
      expect(() => validarRutaRepositorio(trampa)).toThrow('no autorizada');
    } catch (error) {
      const codigo = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
      if (codigo === 'EPERM' || codigo === 'ENOTSUP') {
        return;
      }
      throw error;
    } finally {
      fs.rmSync(fuera, { recursive: true, force: true });
    }
  });

  it('obtenerRaizProyectos debe fallar sin variable de entorno', () => {
    delete process.env.PROJECTS_ROOT;
    expect(() => obtenerRaizProyectos()).toThrow('PROJECTS_ROOT');
  });

  it('esRutaArchivoAbsoluta detecta POSIX y Windows', () => {
    expect(esRutaArchivoAbsoluta('/etc/passwd')).toBe(true);
    expect(esRutaArchivoAbsoluta('C:\\secret.txt')).toBe(true);
    expect(esRutaArchivoAbsoluta('C:/secret.txt')).toBe(true);
    expect(esRutaArchivoAbsoluta('src/index.ts')).toBe(false);
  });

  it('validarRutaArchivoEnRepositorio debe rechazar rutas absolutas POSIX', () => {
    const repo = path.join(raiz, 'mi-repo');
    expect(() => validarRutaArchivoEnRepositorio(repo, path.resolve(os.tmpdir(), 'secret.txt'))).toThrow(
      'relativa'
    );
  });

  it('validarRutaArchivoEnRepositorio debe rechazar rutas absolutas Windows', () => {
    const repo = path.join(raiz, 'mi-repo');
    expect(() => validarRutaArchivoEnRepositorio(repo, 'C:\\secret.txt')).toThrow('relativa');
  });

  it('validarRutaArchivoEnRepositorio debe rechazar .. en la ruta', () => {
    const repo = path.join(raiz, 'mi-repo');
    expect(() => validarRutaArchivoEnRepositorio(repo, path.join('..', '..', 'secret.txt'))).toThrow();
  });

  it('rechaza carpeta-symlink hacia fuera con archivo nuevo inexistente (H1)', async () => {
    const repo = path.join(raiz, 'repo-symlink-dir');
    const fuera = fs.mkdtempSync(path.join(os.tmpdir(), 'abyssan-fuera-dir-'));
    const dirSnapshots = fs.mkdtempSync(path.join(os.tmpdir(), 'abyssan-snaps-'));
    fs.mkdirSync(repo, { recursive: true });
    const enlace = path.join(repo, 'enlace');

    try {
      const tipo = process.platform === 'win32' ? 'junction' : 'dir';
      fs.symlinkSync(fuera, enlace, tipo);

      expect(() => validarRutaArchivoEnRepositorio(repo, 'enlace/nuevo.txt')).toThrow(
        'fuera del repositorio'
      );
      expect(() => validarRutaArchivoEnRepositorio(repo, 'enlace/sub/nuevo.txt')).toThrow(
        'fuera del repositorio'
      );
      expect(() => resolverRutaArchivoSegura(repo, 'enlace/nuevo.txt')).toThrow(
        'fuera del repositorio'
      );

      const adapter = new SimpleGitAdapter(new InMemoryCommandLogAdapter());
      await expect(adapter.escribirArchivoRelativo(repo, 'enlace/nuevo.txt', 'malicioso')).rejects.toThrow(
        'fuera del repositorio'
      );
      await expect(adapter.resolveConflict(repo, 'enlace/nuevo.txt', 'malicioso')).rejects.toThrow(
        'fuera del repositorio'
      );
      expect(fs.existsSync(path.join(fuera, 'nuevo.txt'))).toBe(false);

      // Snapshot legítimo cuyo destino se reemplaza por un symlink antes de restaurar
      const subLegitima = path.join(repo, 'datos');
      fs.mkdirSync(subLegitima, { recursive: true });
      fs.writeFileSync(path.join(subLegitima, 'nota.txt'), 'original', 'utf8');
      const { id } = crearSnapshotArchivos(repo, ['datos/nota.txt'], dirSnapshots);
      fs.rmSync(subLegitima, { recursive: true, force: true });
      fs.symlinkSync(fuera, subLegitima, tipo);

      expect(() => restaurarSnapshot(id, repo, dirSnapshots)).toThrow('fuera del repositorio');
      expect(fs.existsSync(path.join(fuera, 'nota.txt'))).toBe(false);
    } catch (error) {
      const codigo = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
      if (codigo === 'EPERM' || codigo === 'ENOTSUP') {
        return;
      }
      throw error;
    } finally {
      fs.rmSync(fuera, { recursive: true, force: true });
      fs.rmSync(dirSnapshots, { recursive: true, force: true });
    }
  });

  it('rechaza archivo-symlink existente y roto que apuntan fuera de PROJECTS_ROOT (H1)', () => {
    const repo = path.join(raiz, 'repo-symlink-archivo');
    const fuera = fs.mkdtempSync(path.join(os.tmpdir(), 'abyssan-fuera-file-'));
    fs.mkdirSync(repo, { recursive: true });
    const objetivoExistente = path.join(fuera, 'secreto.txt');
    fs.writeFileSync(objetivoExistente, 'confidencial', 'utf8');
    const enlaceExistente = path.join(repo, 'fuga.txt');
    const enlaceRoto = path.join(repo, 'fuga-rota.txt');

    try {
      fs.symlinkSync(objetivoExistente, enlaceExistente, 'file');
      fs.symlinkSync(path.join(fuera, 'aun-no-existe.txt'), enlaceRoto, 'file');

      expect(() => validarRutaArchivoEnRepositorio(repo, 'fuga.txt')).toThrow('fuera del repositorio');
      expect(() => resolverRutaArchivoSegura(repo, 'fuga.txt')).toThrow('fuera del repositorio');
      expect(() => validarRutaArchivoEnRepositorio(repo, 'fuga-rota.txt')).toThrow('fuera del repositorio');
    } catch (error) {
      const codigo = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
      if (codigo === 'EPERM' || codigo === 'ENOTSUP') {
        return;
      }
      throw error;
    } finally {
      fs.rmSync(fuera, { recursive: true, force: true });
    }
  });

  it('acepta archivos existentes y nuevos legítimos dentro del repositorio (H1)', async () => {
    const repo = path.join(raiz, 'repo-legitimo');
    fs.mkdirSync(path.join(repo, 'src'), { recursive: true });
    fs.writeFileSync(path.join(repo, 'src', 'existente.txt'), 'ok', 'utf8');

    expect(validarRutaArchivoEnRepositorio(repo, 'src/existente.txt')).toBe(
      path.normalize('src/existente.txt')
    );
    expect(validarRutaArchivoEnRepositorio(repo, 'src/sub/nuevo.txt')).toBe(
      path.normalize('src/sub/nuevo.txt')
    );

    const adapter = new SimpleGitAdapter(new InMemoryCommandLogAdapter());
    await adapter.escribirArchivoRelativo(repo, 'src/sub/nuevo.txt', 'contenido seguro');
    expect(fs.readFileSync(path.join(repo, 'src', 'sub', 'nuevo.txt'), 'utf8')).toBe('contenido seguro');
  });

  it('validarDestinoNuevo rechaza clone fuera de la raíz', () => {
    expect(() => validarDestinoNuevo('../fuera')).toThrow('no autorizada');
    expect(() => validarDestinoNuevo('..\\fuera')).toThrow();
  });

  it('validarDestinoNuevo acepta una subcarpeta', () => {
    const dest = validarDestinoNuevo('nuevo-repo');
    expect(dest).toBe(canonizarRuta(path.join(raiz, 'nuevo-repo')));
  });

  it('validarUrlClone rechaza file:// y rutas locales', () => {
    expect(() => validarUrlClone('file:///tmp/repo')).toThrow();
    expect(() => validarUrlClone('C:\\secret')).toThrow();
    expect(validarUrlClone('https://github.com/org/repo.git')).toContain('https://');
  });

  it('validarUrlClone rechaza git://, ext, UNC y rutas relativas', () => {
    expect(() => validarUrlClone('git://github.com/org/repo.git')).toThrow('HTTPS o SSH');
    expect(() => validarUrlClone('ext::sh -c evil')).toThrow('HTTPS o SSH');
    expect(() => validarUrlClone('\\\\servidor\\share\\repo.git')).toThrow();
    expect(() => validarUrlClone('../otro-repo')).toThrow('HTTPS o SSH');
    expect(validarUrlClone('ssh://git@github.com/org/repo.git')).toContain('ssh://');
    expect(validarUrlClone('git@github.com:org/repo.git')).toContain('git@');
  });

  it('validarNombreRemoto acepta origin y rechaza flags', () => {
    expect(validarNombreRemoto('origin')).toBe('origin');
    expect(validarNombreRemoto('upstream_1')).toBe('upstream_1');
    expect(() => validarNombreRemoto('-uorigin')).toThrow('Nombre de remoto');
    expect(() => validarNombreRemoto('origin/main')).toThrow('Nombre de remoto');
    expect(() => validarNombreRemoto('foo;bar')).toThrow('Nombre de remoto');
  });

  it('validarHashGit acepta hex y rechaza rangos', () => {
    expect(validarHashGit('abc1234')).toBe('abc1234');
    expect(() => validarHashGit('main...feature')).toThrow();
    expect(() => validarHashGit('--output=/tmp/x')).toThrow();
  });

  it('validarRefGit acepta ramas con barra y rechaza ..', () => {
    expect(validarRefGit('feature/auth')).toBe('feature/auth');
    expect(validarRefGit('HEAD')).toBe('HEAD');
    expect(validarRefGit('origin/main')).toBe('origin/main');
    expect(validarRefGit('v1.0.0')).toBe('v1.0.0');
    expect(() => validarRefGit('main...otra')).toThrow();
    expect(() => validarRefGit('-uorigin')).toThrow();
  });

  it('validarRefGit rechaza reflog, padres y globs', () => {
    expect(() => validarRefGit('HEAD~1')).toThrow('Ref Git');
    expect(() => validarRefGit('main^{}')).toThrow('Ref Git');
    expect(() => validarRefGit('HEAD@{1}')).toThrow('Ref Git');
    expect(() => validarRefGit('--output=/tmp/x')).toThrow('Ref Git');
    expect(() => validarRefGit('foo:bar')).toThrow('Ref Git');
    expect(() => validarRefGit('feature/*')).toThrow('Ref Git');
  });

  it('validarIndiceStash y validarTipoReset rechazan valores extraños', () => {
    expect(validarIndiceStash(0)).toBe(0);
    expect(validarIndiceStash(3)).toBe(3);
    expect(() => validarIndiceStash(-1)).toThrow('Índice de stash');
    expect(() => validarIndiceStash('0};rm')).toThrow('Índice de stash');
    expect(validarTipoReset('hard')).toBe('hard');
    expect(() => validarTipoReset('--hard')).toThrow('Tipo de reset');
  });
});
