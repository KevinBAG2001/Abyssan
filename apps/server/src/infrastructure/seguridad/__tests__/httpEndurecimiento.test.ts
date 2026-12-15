import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Request, Response } from 'express';
import {
  GitController,
  LIMITE_MAXIMO_CONSULTA,
  validarLimiteConsulta,
} from '../../../interfaces/http/controllers/GitController.js';
import {
  crearAppHttp,
  POLITICA_CSP_API,
} from '../../../interfaces/http/crearAppHttp.js';
import type { GitUseCases } from '../../../application/use-cases/GitUseCases.js';

function crearRespuestaMock() {
  return {
    codigo: 200,
    cuerpo: undefined as { exito?: boolean; mensaje?: string; datos?: unknown } | undefined,
    status(codigo: number) {
      this.codigo = codigo;
      return this;
    },
    json(cuerpo: { exito?: boolean; mensaje?: string; datos?: unknown }) {
      this.cuerpo = cuerpo;
      return this;
    },
  };
}

describe('Endurecimiento HTTP: limit en GitController, límite JSON 413 y CSP', () => {
  const raizOriginal = process.env.PROJECTS_ROOT;
  let raiz = '';
  let repo = '';

  afterEach(() => {
    if (raiz) fs.rmSync(raiz, { recursive: true, force: true });
    raiz = '';
    repo = '';
    if (raizOriginal !== undefined) process.env.PROJECTS_ROOT = raizOriginal;
    else delete process.env.PROJECTS_ROOT;
  });

  function prepararRepoTemporal() {
    raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'abyssan-limit-http-'));
    process.env.PROJECTS_ROOT = raiz;
    repo = path.join(raiz, 'demo');
    fs.mkdirSync(repo);
  }

  describe('validación del parámetro limit en getCommits y obtenerReflog', () => {
    it('acepta valores por defecto y enteros válidos hasta LIMITE_MAXIMO_CONSULTA', async () => {
      prepararRepoTemporal();
      const getCommitGraph = vi.fn().mockResolvedValue([]);
      const obtenerReflog = vi.fn().mockResolvedValue([]);
      const controller = new GitController({
        getCommitGraph,
        obtenerReflog,
      } as unknown as GitUseCases);

      const resDefCommits = crearRespuestaMock();
      await controller.getCommits(
        { query: { path: repo } } as unknown as Request,
        resDefCommits as unknown as Response
      );
      expect(resDefCommits.codigo).toBe(200);
      expect(getCommitGraph).toHaveBeenLastCalledWith(fs.realpathSync(repo), 800);

      const resMaxCommits = crearRespuestaMock();
      await controller.getCommits(
        { query: { path: repo, limit: String(LIMITE_MAXIMO_CONSULTA) } } as unknown as Request,
        resMaxCommits as unknown as Response
      );
      expect(resMaxCommits.codigo).toBe(200);
      expect(getCommitGraph).toHaveBeenLastCalledWith(
        fs.realpathSync(repo),
        LIMITE_MAXIMO_CONSULTA
      );

      const resDefReflog = crearRespuestaMock();
      await controller.obtenerReflog(
        { query: { path: repo } } as unknown as Request,
        resDefReflog as unknown as Response
      );
      expect(resDefReflog.codigo).toBe(200);
      expect(obtenerReflog).toHaveBeenLastCalledWith(fs.realpathSync(repo), 20);

      const resValidoReflog = crearRespuestaMock();
      await controller.obtenerReflog(
        { query: { path: repo, limit: '50' } } as unknown as Request,
        resValidoReflog as unknown as Response
      );
      expect(resValidoReflog.codigo).toBe(200);
      expect(obtenerReflog).toHaveBeenLastCalledWith(fs.realpathSync(repo), 50);
    });

    it.each(['0', '-5', '1001', '999999', 'abc', '12.5', '10abc', '1e3'])(
      'responde 400 en getCommits y obtenerReflog para limit=%s sin invocar casos de uso',
      async (limitInvalido) => {
        prepararRepoTemporal();
        const getCommitGraph = vi.fn().mockResolvedValue([]);
        const obtenerReflog = vi.fn().mockResolvedValue([]);
        const controller = new GitController({
          getCommitGraph,
          obtenerReflog,
        } as unknown as GitUseCases);

        const resCommits = crearRespuestaMock();
        await controller.getCommits(
          { query: { path: repo, limit: limitInvalido } } as unknown as Request,
          resCommits as unknown as Response
        );
        expect(resCommits.codigo).toBe(400);
        expect(resCommits.cuerpo?.exito).toBe(false);
        expect(getCommitGraph).not.toHaveBeenCalled();

        const resReflog = crearRespuestaMock();
        await controller.obtenerReflog(
          { query: { path: repo, limit: limitInvalido } } as unknown as Request,
          resReflog as unknown as Response
        );
        expect(resReflog.codigo).toBe(400);
        expect(resReflog.cuerpo?.exito).toBe(false);
        expect(obtenerReflog).not.toHaveBeenCalled();
      }
    );

    it('rechaza arreglos de query en validarLimiteConsulta', () => {
      const resultado = validarLimiteConsulta(['10', '20'], 800);
      expect(resultado.valido).toBe(false);
    });
  });

  describe('límite de express.json (413) y cabecera Content-Security-Policy', () => {
    let servidor: http.Server;
    let baseUrl = '';

    beforeAll(async () => {
      const app = crearAppHttp();
      servidor = http.createServer(app);
      await new Promise<void>((resolver) => {
        servidor.listen(0, '127.0.0.1', () => resolver());
      });
      const direccion = servidor.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${direccion.port}`;
    });

    afterAll(async () => {
      await new Promise<void>((resolver, rechazar) => {
        servidor.close((err) => (err ? rechazar(err) : resolver()));
      });
    });

    it('incluye Content-Security-Policy y X-Content-Type-Options en respuestas del API', async () => {
      const res = await fetch(`${baseUrl}/health`);
      expect(res.status).toBe(200);
      expect(res.headers.get('content-security-policy')).toBe(POLITICA_CSP_API);
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    });

    it('responde 413 cuando el cuerpo JSON supera el límite de 1mb', async () => {
      const payloadGrande = JSON.stringify({
        token: 'a'.repeat(1024 * 1024 + 1024),
      });
      const res = await fetch(`${baseUrl}/api/sesion`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://localhost:5174',
        },
        body: payloadGrande,
      });

      expect(res.status).toBe(413);
      const cuerpo = (await res.json()) as { exito: boolean; mensaje: string };
      expect(cuerpo.exito).toBe(false);
      expect(cuerpo.mensaje).toMatch(/1mb/i);
    });
  });
});
