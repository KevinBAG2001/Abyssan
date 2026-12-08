import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  obtenerRutaHooksVacia,
  opcionesSimpleGitAbyssan,
  simpleGitAbyssan,
} from '../../git/simpleGitAbyssan.js';
import { SimpleGitAdapter } from '../../git/SimpleGitAdapter.js';
import { InMemoryCommandLogAdapter } from '../../logging/InMemoryCommandLogAdapter.js';

function escribirScriptTestigo(rutaScript: string, archivoTestigo: string): void {
  const testigoPosix = archivoTestigo.replace(/\\/g, '/');
  fs.writeFileSync(rutaScript, `#!/bin/sh\necho "ejecutado" > "${testigoPosix}"\nexit 0\n`, {
    encoding: 'utf8',
    mode: 0o755,
  });
  try {
    fs.chmodSync(rutaScript, 0o755);
  } catch {
    // En Windows chmod es no-op
  }
}

describe('Endurecimiento Git contra repositorios maliciosos (H3)', { timeout: 25_000 }, () => {
  const raizOriginal = process.env.PROJECTS_ROOT;
  let raiz: string;
  let repo: string;
  let adapter: SimpleGitAdapter;

  beforeEach(async () => {
    raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'abyssan-malicioso-'));
    process.env.PROJECTS_ROOT = raiz;
    repo = path.join(raiz, 'repo');
    fs.mkdirSync(repo, { recursive: true });

    const git = simpleGitAbyssan(repo);
    await git.init(['-b', 'main']);
    await git.addConfig('user.name', 'Test Seguridad');
    await git.addConfig('user.email', 'seguridad@abyssan.dev');
    fs.writeFileSync(path.join(repo, 'archivo.txt'), 'linea 1\n', 'utf8');
    await git.add('.');
    await git.commit('commit inicial');

    adapter = new SimpleGitAdapter(new InMemoryCommandLogAdapter());
  });

  afterEach(() => {
    if (raizOriginal !== undefined) process.env.PROJECTS_ROOT = raizOriginal;
    else delete process.env.PROJECTS_ROOT;
    try {
      fs.rmSync(raiz, { recursive: true, force: true });
    } catch {
      // Windows puede retener locks brevemente
    }
  });

  it('no ejecuta hooks pre-commit ni post-checkout del repositorio (.git/hooks y core.hooksPath)', async () => {
    const testigoPreCommit = path.join(raiz, 'testigo-pre-commit.txt');
    const testigoPostCheckout = path.join(raiz, 'testigo-post-checkout.txt');
    const testigoCustomHook = path.join(raiz, 'testigo-custom-hook.txt');

    const hooksDir = path.join(repo, '.git', 'hooks');
    fs.mkdirSync(hooksDir, { recursive: true });
    escribirScriptTestigo(path.join(hooksDir, 'pre-commit'), testigoPreCommit);
    escribirScriptTestigo(path.join(hooksDir, 'post-checkout'), testigoPostCheckout);

    // También inyectamos core.hooksPath malicioso en .git/config del repo
    const hooksRepo = path.join(repo, 'hooks-maliciosos');
    fs.mkdirSync(hooksRepo, { recursive: true });
    escribirScriptTestigo(path.join(hooksRepo, 'pre-commit'), testigoCustomHook);
    escribirScriptTestigo(path.join(hooksRepo, 'post-checkout'), testigoCustomHook);
    fs.appendFileSync(
      path.join(repo, '.git', 'config'),
      `\n[core]\n\thooksPath = ${hooksRepo.replace(/\\/g, '/')}\n`,
      'utf8'
    );

    fs.writeFileSync(path.join(repo, 'archivo.txt'), 'linea 1\nlinea 2\n', 'utf8');
    await adapter.stageFile(repo, 'archivo.txt');
    await adapter.commit(repo, 'commit sin ejecutar hooks');

    await adapter.createBranch(repo, 'rama-prueba');
    await adapter.checkout(repo, 'main');

    expect(fs.existsSync(testigoPreCommit)).toBe(false);
    expect(fs.existsSync(testigoPostCheckout)).toBe(false);
    expect(fs.existsSync(testigoCustomHook)).toBe(false);
  });

  it('desactiva core.fsmonitor, diff.external y textconv maliciosos del repositorio', async () => {
    const testigoFsmonitor = path.join(raiz, 'testigo-fsmonitor.txt');
    const testigoExtDiff = path.join(raiz, 'testigo-extdiff.txt');
    const testigoTextconv = path.join(raiz, 'testigo-textconv.txt');

    const scriptFsmonitor = path.join(raiz, 'fsmonitor.sh');
    const scriptExtDiff = path.join(raiz, 'extdiff.sh');
    const scriptTextconv = path.join(raiz, 'textconv.sh');
    escribirScriptTestigo(scriptFsmonitor, testigoFsmonitor);
    escribirScriptTestigo(scriptExtDiff, testigoExtDiff);
    escribirScriptTestigo(scriptTextconv, testigoTextconv);

    fs.writeFileSync(path.join(repo, '.gitattributes'), '*.txt diff=malicioso\n', 'utf8');
    fs.appendFileSync(
      path.join(repo, '.git', 'config'),
      [
        '',
        '[core]',
        `\tfsmonitor = ${scriptFsmonitor.replace(/\\/g, '/')}`,
        '[diff]',
        `\texternal = ${scriptExtDiff.replace(/\\/g, '/')}`,
        '[diff "malicioso"]',
        `\ttextconv = ${scriptTextconv.replace(/\\/g, '/')}`,
        '',
      ].join('\n'),
      'utf8'
    );

    fs.writeFileSync(path.join(repo, 'archivo.txt'), 'cambio local\n', 'utf8');

    const estado = await adapter.getStatus(repo);
    expect(estado.files.length).toBeGreaterThan(0);

    const diffTrabajo = await adapter.getDiff(repo, 'archivo.txt', false);
    expect(diffTrabajo).toContain('cambio local');

    const head = await adapter.obtenerHashHead(repo);
    const diffCommit = await adapter.getDiff(repo, 'archivo.txt', false, { commit: head });
    expect(diffCommit).toContain('linea 1');

    expect(fs.existsSync(testigoFsmonitor)).toBe(false);
    expect(fs.existsSync(testigoExtDiff)).toBe(false);
    expect(fs.existsSync(testigoTextconv)).toBe(false);
  });

  it('usa /dev/null en POSIX, un directorio vacío propio en Windows y no habilita flags unsafe', async () => {
    expect(obtenerRutaHooksVacia('linux')).toBe('/dev/null');
    expect(obtenerRutaHooksVacia('darwin')).toBe('/dev/null');

    const rutaWin = obtenerRutaHooksVacia('win32');
    expect(fs.existsSync(rutaWin)).toBe(true);
    expect(fs.statSync(rutaWin).isDirectory()).toBe(true);
    expect(fs.readdirSync(rutaWin)).toEqual([]);

    expect('unsafe' in opcionesSimpleGitAbyssan).toBe(false);
    await expect(
      simpleGitAbyssan(repo).raw(['config', 'core.sshCommand', 'echo pwned'])
    ).rejects.toThrow();
  });
});
