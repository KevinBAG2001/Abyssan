import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { simpleGit, type SimpleGit, type SimpleGitOptions } from 'simple-git';

/** Variables Git que simple-git v4 no pasa al hijo salvo allowlist explícita. */
const ENTORNO_GIT_PERMITIDO = [
  'GIT_CONFIG_GLOBAL',
  'GIT_CONFIG_SYSTEM',
  'GIT_CONFIG_NOSYSTEM',
  'GIT_CONFIG_COUNT',
  'GIT_TERMINAL_PROMPT',
  'GIT_AUTHOR_NAME',
  'GIT_AUTHOR_EMAIL',
  'GIT_COMMITTER_NAME',
  'GIT_COMMITTER_EMAIL',
  ...Array.from({ length: 8 }, (_, i) => [`GIT_CONFIG_KEY_${i}`, `GIT_CONFIG_VALUE_${i}`]).flat(),
] as const;

/**
 * Claves estrictamente acotadas que Abyssan necesita configurar por invocación o vía GIT_CONFIG_KEY_n:
 * - core.hooksPath y core.fsmonitor: neutralizan hooks y fsmonitor de repositorios no confiables.
 * - credential.helper: desactivado a vacío en auth HTTPS (entornoAuthGitHttps.ts).
 * Al usar allowConfig y allowEnvironment explícitos no se habilita ningún `unsafe.allowUnsafe*`.
 */
const CLAVES_CONFIG_PERMITIDAS = [
  'core.hooksPath',
  'core.fsmonitor',
  'credential.helper',
] as const;

let rutaHooksVaciaWindows: string | undefined;

/**
 * Ruta vacía segura para `core.hooksPath`: `/dev/null` en POSIX y un directorio
 * vacío propio en Windows para impedir la ejecución de hooks del repositorio.
 */
export function obtenerRutaHooksVacia(plataforma: NodeJS.Platform = process.platform): string {
  if (plataforma !== 'win32') {
    return '/dev/null';
  }
  if (!rutaHooksVaciaWindows || !fs.existsSync(rutaHooksVaciaWindows)) {
    const dir = path.join(os.tmpdir(), 'abyssan-hooks-vacios');
    fs.mkdirSync(dir, { recursive: true });
    rutaHooksVaciaWindows = dir.replace(/\\/g, '/');
  }
  return rutaHooksVaciaWindows;
}

function configSeguraPorInvocacion(): string[] {
  return [
    `core.hooksPath=${obtenerRutaHooksVacia()}`,
    'core.fsmonitor=false',
  ];
}

const OPCIONES_BASE: Pick<SimpleGitOptions, 'allowEnvironment' | 'allowConfig' | 'config'> = {
  allowEnvironment: [...ENTORNO_GIT_PERMITIDO],
  allowConfig: [...CLAVES_CONFIG_PERMITIDAS],
  config: configSeguraPorInvocacion(),
};

/** Opciones compartidas (p. ej. tests que envuelven simple-git). */
export const opcionesSimpleGitAbyssan = OPCIONES_BASE;

function combinarOpciones(extra?: Partial<SimpleGitOptions>): Partial<SimpleGitOptions> {
  const configBase = configSeguraPorInvocacion();
  if (!extra) {
    return {
      allowEnvironment: [...ENTORNO_GIT_PERMITIDO],
      allowConfig: [...CLAVES_CONFIG_PERMITIDAS],
      config: configBase,
    };
  }
  return {
    ...extra,
    allowEnvironment: extra.allowEnvironment
      ? [...ENTORNO_GIT_PERMITIDO, ...extra.allowEnvironment]
      : [...ENTORNO_GIT_PERMITIDO],
    allowConfig: extra.allowConfig
      ? [...CLAVES_CONFIG_PERMITIDAS, ...extra.allowConfig]
      : [...CLAVES_CONFIG_PERMITIDAS],
    config: extra.config ? [...configBase, ...extra.config] : configBase,
  };
}

/** Instancia simple-git endurecida contra repositorios maliciosos (hooks/fsmonitor desactivados). */
export function simpleGitAbyssan(
  baseDir?: string | Partial<SimpleGitOptions>,
  options?: Partial<SimpleGitOptions>,
): SimpleGit {
  if (typeof baseDir === 'string') {
    return simpleGit(baseDir, combinarOpciones(options));
  }
  return simpleGit(combinarOpciones(baseDir));
}
