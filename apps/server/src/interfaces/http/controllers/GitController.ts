import { Request, Response } from 'express';
import { GitUseCases } from '../../../application/use-cases/GitUseCases.js';
import {
  obtenerRaizProyectos,
  validarRutaRepositorio,
  validarRutaArchivoEnRepositorio,
  validarDestinoNuevo,
  validarUrlClone,
  validarNombreRemoto,
  validarHashGit,
  validarRefGit,
  validarIndiceStash,
  validarTipoReset,
} from '../../../infrastructure/seguridad/validarRutaRepositorio.js';
import type { TipoOperacionPreview } from '../../../domain/entities/GitEntities.js';
import { codigoHttpDeError, responderExito, responderFallo } from '../respuestaApi.js';
import { mensajeErrorGit } from '../../../application/git/mensajeErrorGit.js';
import { exigirConfirmacion } from '../../../infrastructure/seguridad/confirmacionDestructiva.js';
import { PATRON_ID_OPERACION } from '../../../application/operaciones/operacionesAsincronas.js';

export const LIMITE_MAXIMO_CONSULTA = 1000;

type ResultadoLimite =
  | { valido: true; valor: number }
  | { valido: false; mensaje: string };

export function validarLimiteConsulta(
  valor: unknown,
  porDefecto: number,
  maximo = LIMITE_MAXIMO_CONSULTA
): ResultadoLimite {
  if (valor === undefined || valor === '') {
    return { valido: true, valor: porDefecto };
  }
  if (typeof valor !== 'string') {
    return {
      valido: false,
      mensaje: `Parámetro limit inválido: debe ser un entero entre 1 y ${maximo}`,
    };
  }
  const limpio = valor.trim();
  if (!/^\d+$/.test(limpio)) {
    return {
      valido: false,
      mensaje: `Parámetro limit inválido: debe ser un entero entre 1 y ${maximo}`,
    };
  }
  const numero = Number(limpio);
  if (!Number.isSafeInteger(numero) || numero < 1 || numero > maximo) {
    return {
      valido: false,
      mensaje: `Parámetro limit fuera de rango: debe estar entre 1 y ${maximo}`,
    };
  }
  return { valido: true, valor: numero };
}

export class GitController {
  constructor(private gitUseCases: GitUseCases) {}

  private responderError(res: Response, error: unknown) {
    const mensaje = mensajeErrorGit(error);
    responderFallo(res, mensaje, codigoHttpDeError(error));
  }

  private falta(res: Response, mensaje: string) {
    responderFallo(res, mensaje, 400);
  }

  private validarRepo(repoPath: string): string {
    return validarRutaRepositorio(repoPath);
  }

  async listRepositories(req: Request, res: Response) {
    try {
      const rootPath = (req.query.root as string) || obtenerRaizProyectos();
      const raizValidada = validarRutaRepositorio(rootPath);
      const repos = await this.gitUseCases.listRepositories(raizValidada);
      responderExito(res, repos, 'Repositorios listados');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async getStatus(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string;
      if (!repoPath) return this.falta(res, 'Parámetro path es requerido');
      const status = await this.gitUseCases.getRepositoryStatus(this.validarRepo(repoPath));
      responderExito(res, status, 'Estado del repositorio');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async getCommits(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string;
      if (!repoPath) return this.falta(res, 'Parámetro path es requerido');
      const limite = validarLimiteConsulta(req.query.limit, 800);
      if (!limite.valido) return this.falta(res, limite.mensaje);
      const commits = await this.gitUseCases.getCommitGraph(this.validarRepo(repoPath), limite.valor);
      responderExito(res, commits, 'Grafo de commits');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async getBranches(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string;
      if (!repoPath) return this.falta(res, 'Parámetro path es requerido');
      const branches = await this.gitUseCases.getBranches(this.validarRepo(repoPath));
      responderExito(res, branches, 'Ramas listadas');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async compareBranches(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string;
      const base = req.query.base as string;
      const target = req.query.target as string;
      if (!repoPath || !base || !target) {
        return this.falta(res, 'Parámetros path, base y target son requeridos');
      }
      const comparison = await this.gitUseCases.compareBranches(
        this.validarRepo(repoPath),
        validarRefGit(base),
        validarRefGit(target)
      );
      responderExito(res, comparison, 'Comparación de ramas');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async merge(req: Request, res: Response) {
    try {
      const { repoPath, sourceBranch, noFf } = req.body;
      if (!repoPath || !sourceBranch) {
        return this.falta(res, 'repoPath y sourceBranch son requeridos');
      }
      const origen = validarRefGit(sourceBranch);
      const operacion = await this.gitUseCases.merge(this.validarRepo(repoPath), origen, noFf);
      responderExito(res, { operacion }, `Merge de ${origen} completado`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async getDiff(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string;
      const file = req.query.file as string | undefined;
      const staged = req.query.staged === 'true';
      const commit = req.query.commit as string | undefined;
      const desde = req.query.desde as string | undefined;
      const hasta = req.query.hasta as string | undefined;
      if (!repoPath) return this.falta(res, 'Parámetro path es requerido');
      const repoValidado = this.validarRepo(repoPath);
      const archivo = file ? validarRutaArchivoEnRepositorio(repoValidado, file) : undefined;
      const diff = await this.gitUseCases.getDiff(repoValidado, archivo, staged, {
        commit: commit ? validarHashGit(commit) : undefined,
        desde: desde ? validarRefGit(desde) : undefined,
        hasta: hasta ? validarRefGit(hasta) : undefined,
      });
      responderExito(res, diff, 'Diff obtenido');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async listarArchivosCambio(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string;
      const hash = req.query.hash as string | undefined;
      const base = req.query.base as string | undefined;
      const target = req.query.target as string | undefined;
      if (!repoPath) return this.falta(res, 'Parámetro path es requerido');
      const repoValidado = this.validarRepo(repoPath);
      if (hash) {
        const archivos = await this.gitUseCases.listarArchivosCommit(repoValidado, validarHashGit(hash));
        responderExito(res, archivos, 'Archivos del commit');
        return;
      }
      if (base && target) {
        const archivos = await this.gitUseCases.listarArchivosEntreRefs(
          repoValidado,
          validarRefGit(base),
          validarRefGit(target)
        );
        responderExito(res, archivos, 'Archivos entre refs');
        return;
      }
      return this.falta(res, 'Indica hash de commit o base y target de ramas');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async stage(req: Request, res: Response) {
    try {
      const { repoPath, file, all } = req.body;
      if (!repoPath) return this.falta(res, 'repoPath es requerido');
      const repoValidado = this.validarRepo(repoPath);
      const archivo = file ? validarRutaArchivoEnRepositorio(repoValidado, file) : undefined;
      await this.gitUseCases.stage(repoValidado, archivo, all);
      responderExito(res, {}, 'Archivos preparados en staging');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async unstage(req: Request, res: Response) {
    try {
      const { repoPath, file } = req.body;
      if (!repoPath || !file) return this.falta(res, 'repoPath y file son requeridos');
      const repoValidado = this.validarRepo(repoPath);
      const archivo = validarRutaArchivoEnRepositorio(repoValidado, file);
      await this.gitUseCases.unstage(repoValidado, archivo);
      responderExito(res, {}, 'Archivo removido de staging');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async commit(req: Request, res: Response) {
    try {
      const { repoPath, message, description } = req.body;
      if (!repoPath || !message) return this.falta(res, 'repoPath y message son requeridos');
      const commitHash = await this.gitUseCases.commit(this.validarRepo(repoPath), message, description);
      responderExito(res, { hash: commitHash }, 'Commit realizado exitosamente');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async checkout(req: Request, res: Response) {
    try {
      const { repoPath, target } = req.body;
      if (!repoPath || !target) return this.falta(res, 'repoPath y target son requeridos');
      const destino = validarRefGit(target);
      await this.gitUseCases.checkout(this.validarRepo(repoPath), destino);
      responderExito(res, {}, `Cambiado a ${destino}`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async createBranch(req: Request, res: Response) {
    try {
      const { repoPath, branchName, startPoint } = req.body;
      if (!repoPath || !branchName) return this.falta(res, 'repoPath y branchName son requeridos');
      const rama = validarRefGit(branchName);
      const origen = startPoint ? validarRefGit(startPoint) : undefined;
      await this.gitUseCases.createBranch(this.validarRepo(repoPath), rama, origen);
      responderExito(res, {}, `Rama ${rama} creada con éxito`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async pull(req: Request, res: Response) {
    try {
      const { repoPath, modo } = req.body as { repoPath?: string; modo?: 'merge' | 'rebase' };
      if (!repoPath) return this.falta(res, 'repoPath es requerido');
      const modoPull = modo === 'rebase' ? 'rebase' : 'merge';
      const operacion = await this.gitUseCases.programarPull(this.validarRepo(repoPath), modoPull);
      responderExito(res, { operacion }, `Pull (${modoPull}) en curso`, 202);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async push(req: Request, res: Response) {
    try {
      const { repoPath } = req.body;
      if (!repoPath) return this.falta(res, 'repoPath es requerido');
      const operacion = await this.gitUseCases.programarPush(this.validarRepo(repoPath));
      responderExito(res, { operacion }, 'Push en curso', 202);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async getRemotes(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string;
      if (!repoPath) return this.falta(res, 'Parámetro path es requerido');
      const remotes = await this.gitUseCases.getRemotes(this.validarRepo(repoPath));
      responderExito(res, remotes, 'Remotos listados');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async addRemote(req: Request, res: Response) {
    try {
      const { repoPath, name, url } = req.body;
      if (!repoPath || !name || !url) {
        return this.falta(res, 'repoPath, name y url son requeridos');
      }
      const nombre = validarNombreRemoto(name);
      const urlValida = validarUrlClone(url);
      await this.gitUseCases.addRemote(this.validarRepo(repoPath), nombre, urlValida);
      responderExito(res, {}, `Remoto ${nombre} añadido`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async removeRemote(req: Request, res: Response) {
    try {
      const { repoPath, name } = req.body;
      if (!repoPath || !name) {
        return this.falta(res, 'repoPath y name son requeridos');
      }
      const nombre = validarNombreRemoto(name);
      await this.gitUseCases.removeRemote(this.validarRepo(repoPath), nombre);
      responderExito(res, {}, `Remoto ${nombre} eliminado`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async fetch(req: Request, res: Response) {
    try {
      const { repoPath, prune } = req.body;
      if (!repoPath) return this.falta(res, 'repoPath es requerido');
      const operacion = await this.gitUseCases.programarFetch(this.validarRepo(repoPath), prune !== false);
      responderExito(res, { operacion }, 'Fetch en curso', 202);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async getStashes(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string;
      if (!repoPath) return this.falta(res, 'Parámetro path es requerido');
      const stashes = await this.gitUseCases.getStashes(this.validarRepo(repoPath));
      responderExito(res, stashes, 'Stashes listados');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async saveStash(req: Request, res: Response) {
    try {
      const { repoPath, message } = req.body;
      if (!repoPath) return this.falta(res, 'repoPath es requerido');
      await this.gitUseCases.saveStash(this.validarRepo(repoPath), message);
      responderExito(res, {}, 'Stash guardado');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async popStash(req: Request, res: Response) {
    try {
      const { repoPath, index } = req.body;
      if (!repoPath) return this.falta(res, 'repoPath es requerido');
      await this.gitUseCases.popStash(this.validarRepo(repoPath), validarIndiceStash(index ?? 0));
      responderExito(res, {}, 'Stash aplicado y removido');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async dropStash(req: Request, res: Response) {
    try {
      const { repoPath, index } = req.body;
      if (!repoPath) return this.falta(res, 'repoPath es requerido');
      await this.gitUseCases.dropStash(this.validarRepo(repoPath), validarIndiceStash(index ?? 0));
      responderExito(res, {}, 'Stash eliminado');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async getTags(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string;
      if (!repoPath) return this.falta(res, 'Parámetro path es requerido');
      const tags = await this.gitUseCases.getTags(this.validarRepo(repoPath));
      responderExito(res, tags, 'Tags listados');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async createTag(req: Request, res: Response) {
    try {
      const { repoPath, tagName, targetHash } = req.body;
      if (!repoPath || !tagName) return this.falta(res, 'repoPath y tagName son requeridos');
      const nombre = validarRefGit(tagName);
      const hash = targetHash ? validarHashGit(targetHash) : undefined;
      await this.gitUseCases.createTag(this.validarRepo(repoPath), nombre, hash);
      responderExito(res, {}, `Tag "${nombre}" creado`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async cherryPick(req: Request, res: Response) {
    try {
      const { repoPath, hash } = req.body;
      if (!repoPath || !hash) return this.falta(res, 'repoPath y hash son requeridos');
      const commit = validarHashGit(hash);
      await this.gitUseCases.cherryPick(this.validarRepo(repoPath), commit);
      responderExito(res, {}, `Cherry-pick de ${commit.substring(0, 7)} aplicado`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async revert(req: Request, res: Response) {
    try {
      const { repoPath, hash } = req.body;
      if (!repoPath || !hash) return this.falta(res, 'repoPath y hash son requeridos');
      const commit = validarHashGit(hash);
      await this.gitUseCases.revert(this.validarRepo(repoPath), commit);
      responderExito(res, {}, `Commit ${commit.substring(0, 7)} revertido`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async reset(req: Request, res: Response) {
    try {
      const { repoPath, type, target, confirmado } = req.body;
      if (!repoPath || !type || !target) return this.falta(res, 'repoPath, type y target son requeridos');
      const tipo = validarTipoReset(type);
      const destino = validarRefGit(target);
      if (tipo === 'hard') exigirConfirmacion(confirmado);
      await this.gitUseCases.reset(this.validarRepo(repoPath), tipo, destino);
      responderExito(res, {}, `Reset (${tipo}) a ${destino} ejecutado`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async getConflict(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string;
      const file = req.query.file as string;
      if (!repoPath || !file) return this.falta(res, 'Parámetros path y file son requeridos');
      const repoValidado = this.validarRepo(repoPath);
      const archivo = validarRutaArchivoEnRepositorio(repoValidado, file);
      const conflict = await this.gitUseCases.getConflict(repoValidado, archivo);
      responderExito(res, conflict, 'Conflicto obtenido');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async resolveConflict(req: Request, res: Response) {
    try {
      const { repoPath, file, resolvedContent } = req.body;
      if (!repoPath || !file || resolvedContent === undefined) {
        return this.falta(res, 'repoPath, file y resolvedContent son requeridos');
      }
      const repoValidado = this.validarRepo(repoPath);
      const archivo = validarRutaArchivoEnRepositorio(repoValidado, file);
      await this.gitUseCases.resolveConflict(repoValidado, archivo, resolvedContent);
      responderExito(res, {}, `Conflicto en ${file} resuelto`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  getLogs(_req: Request, res: Response) {
    const logs = this.gitUseCases.getAuditLogs();
    responderExito(res, logs, 'Log de comandos');
  }

  listarOperaciones(_req: Request, res: Response) {
    responderExito(res, this.gitUseCases.listarOperaciones(), 'Operaciones Git');
  }

  obtenerOperacion(req: Request, res: Response) {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    if (!PATRON_ID_OPERACION.test(id)) {
      return this.falta(res, 'Identificador de operación no válido');
    }
    const operacion = this.gitUseCases.obtenerOperacion(id);
    if (!operacion) {
      return responderFallo(res, 'Operación no encontrada', 404);
    }
    responderExito(res, operacion, 'Operación');
  }

  async discardArchivo(req: Request, res: Response) {
    try {
      const { repoPath, file, confirmado } = req.body;
      if (!repoPath || !file) return this.falta(res, 'repoPath y file son requeridos');
      exigirConfirmacion(confirmado);
      const repoValidado = this.validarRepo(repoPath);
      const archivo = validarRutaArchivoEnRepositorio(repoValidado, file);
      await this.gitUseCases.discardArchivo(repoValidado, archivo);
      responderExito(res, {}, `Cambios de ${archivo} descartados`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async abortarMerge(req: Request, res: Response) {
    try {
      const { repoPath, confirmado } = req.body;
      if (!repoPath) return this.falta(res, 'repoPath es requerido');
      exigirConfirmacion(confirmado);
      await this.gitUseCases.abortarMerge(this.validarRepo(repoPath));
      responderExito(res, {}, 'Merge abortado');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async continuarMerge(req: Request, res: Response) {
    try {
      const { repoPath } = req.body;
      if (!repoPath) return this.falta(res, 'repoPath es requerido');
      await this.gitUseCases.continuarMerge(this.validarRepo(repoPath));
      responderExito(res, {}, 'Merge continuado');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async clonarRepositorio(req: Request, res: Response) {
    try {
      const { url, nombreCarpeta } = req.body as { url?: string; nombreCarpeta?: string };
      if (!url || !nombreCarpeta) return this.falta(res, 'url y nombreCarpeta son requeridos');
      const urlValida = validarUrlClone(url);
      const destino = validarDestinoNuevo(nombreCarpeta);
      const operacion = await this.gitUseCases.programarClon(urlValida, destino);
      responderExito(res, { path: destino, operacion }, `Clon de ${nombreCarpeta} en curso`, 202);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async inicializarRepositorio(req: Request, res: Response) {
    try {
      const { nombreCarpeta } = req.body as { nombreCarpeta?: string };
      if (!nombreCarpeta) return this.falta(res, 'nombreCarpeta es requerido');
      const destino = validarDestinoNuevo(nombreCarpeta);
      await this.gitUseCases.inicializarRepositorio(destino);
      responderExito(res, { path: destino }, `Repositorio inicializado en ${nombreCarpeta}`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async deleteLocalBranch(req: Request, res: Response) {
    try {
      const { repoPath, branchName, confirmado } = req.body;
      if (!repoPath || !branchName) return this.falta(res, 'repoPath y branchName son requeridos');
      const rama = validarRefGit(branchName);
      exigirConfirmacion(confirmado);
      await this.gitUseCases.deleteLocalBranch(this.validarRepo(repoPath), rama);
      responderExito(res, {}, `Rama ${rama} eliminada`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async renameLocalBranch(req: Request, res: Response) {
    try {
      const { repoPath, nombreActual, nombreNuevo } = req.body;
      if (!repoPath || !nombreActual || !nombreNuevo) {
        return this.falta(res, 'repoPath, nombreActual y nombreNuevo son requeridos');
      }
      const actual = validarRefGit(nombreActual);
      const nuevo = validarRefGit(nombreNuevo);
      await this.gitUseCases.renameLocalBranch(this.validarRepo(repoPath), actual, nuevo);
      responderExito(res, {}, `Rama renombrada a ${nuevo}`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async obtenerInfoAmend(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string;
      if (!repoPath) return this.falta(res, 'Parámetro path es requerido');
      const info = await this.gitUseCases.obtenerInfoAmend(this.validarRepo(repoPath));
      responderExito(res, info, 'Info de amend');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async enmendarCommit(req: Request, res: Response) {
    try {
      const { repoPath, message, confirmarRemoto } = req.body;
      if (!repoPath || !message) return this.falta(res, 'repoPath y message son requeridos');
      const hash = await this.gitUseCases.enmendarCommit(
        this.validarRepo(repoPath),
        message,
        Boolean(confirmarRemoto)
      );
      responderExito(res, { hash }, 'Commit enmendado');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async obtenerReflog(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string;
      if (!repoPath) return this.falta(res, 'Parámetro path es requerido');
      const limite = validarLimiteConsulta(req.query.limit, 20);
      if (!limite.valido) return this.falta(res, limite.mensaje);
      const entradas = await this.gitUseCases.obtenerReflog(this.validarRepo(repoPath), limite.valor);
      responderExito(res, entradas, 'Reflog');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  obtenerUltimaOperacion(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string | undefined;
      const validado = repoPath ? this.validarRepo(repoPath) : undefined;
      const op = this.gitUseCases.obtenerUltimaOperacion(validado);
      responderExito(res, op, 'Última operación');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  listarJournal(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string;
      if (!repoPath) return this.falta(res, 'Parámetro path es requerido');
      const entradas = this.gitUseCases.listarJournal(this.validarRepo(repoPath));
      responderExito(res, entradas, 'Journal de operaciones');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async deshacer(req: Request, res: Response) {
    try {
      const { repoPath, id } = req.body;
      if (!repoPath) return this.falta(res, 'repoPath es requerido');
      if (id !== undefined && (typeof id !== 'string' || id.length === 0)) {
        return this.falta(res, 'id de journal inválido');
      }
      await this.gitUseCases.deshacer(this.validarRepo(repoPath), id);
      responderExito(res, {}, 'Operación deshecha');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async obtenerIdentidad(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string;
      if (!repoPath) return this.falta(res, 'Parámetro path es requerido');
      const identidad = await this.gitUseCases.obtenerIdentidad(this.validarRepo(repoPath));
      responderExito(res, identidad, 'Identidad git');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async configurarIdentidad(req: Request, res: Response) {
    try {
      const { repoPath, nombre, correo, global: esGlobal } = req.body;
      if (!repoPath || !nombre || !correo) {
        return this.falta(res, 'repoPath, nombre y correo son requeridos');
      }
      await this.gitUseCases.configurarIdentidad(this.validarRepo(repoPath), nombre, correo, Boolean(esGlobal));
      responderExito(res, {}, `Identidad configurada (${esGlobal ? 'global' : 'local'})`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async mergeBase(req: Request, res: Response) {
    try {
      const repoPath = req.query.path as string;
      const refA = req.query.refA as string;
      const refB = req.query.refB as string;
      if (!repoPath || !refA || !refB) {
        return this.falta(res, 'Parámetros path, refA y refB son requeridos');
      }
      const hash = await this.gitUseCases.mergeBase(
        this.validarRepo(repoPath),
        validarRefGit(refA),
        validarRefGit(refB),
      );
      responderExito(res, { hash }, hash ? 'Merge-base encontrado' : 'Sin ancestro común');
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }

  async previewOperacion(req: Request, res: Response) {
    try {
      const { repoPath, operacion, sourceBranch, type, target, hash } = req.body;
      if (!repoPath || !operacion) return this.falta(res, 'repoPath y operacion son requeridos');
      const operacionesValidas = ['merge', 'reset', 'cherry-pick', 'revert'];
      if (!operacionesValidas.includes(operacion)) {
        return this.falta(
          res,
          `Operación de preview no soportada: ${operacion}. Válidas: ${operacionesValidas.join(', ')}`
        );
      }
      const preview = await this.gitUseCases.previewOperacion(
        this.validarRepo(repoPath),
        operacion as TipoOperacionPreview,
        {
          sourceBranch: sourceBranch ? validarRefGit(sourceBranch) : undefined,
          type: type ? validarTipoReset(type) : undefined,
          target: target ? validarRefGit(target) : undefined,
          hash: hash ? validarHashGit(hash) : undefined,
        }
      );
      responderExito(res, preview, `Preview de ${operacion}`);
    } catch (error: unknown) {
      this.responderError(res, error);
    }
  }
}
