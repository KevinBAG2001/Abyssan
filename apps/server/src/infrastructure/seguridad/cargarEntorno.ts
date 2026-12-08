import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function aplicarArchivoEnv(ruta: string): void {
  if (!fs.existsSync(ruta)) return;
  const texto = fs.readFileSync(ruta, 'utf8');
  for (const linea of texto.split('\n')) {
    const recortada = linea.trim();
    if (!recortada || recortada.startsWith('#')) continue;
    const idx = recortada.indexOf('=');
    if (idx <= 0) continue;
    const clave = recortada.slice(0, idx).trim();
    let valor = recortada.slice(idx + 1).trim();
    if (
      (valor.startsWith('"') && valor.endsWith('"')) ||
      (valor.startsWith("'") && valor.endsWith("'"))
    ) {
      valor = valor.slice(1, -1);
    }
    if (process.env[clave] === undefined) {
      process.env[clave] = valor;
    }
  }
}

function buscarHaciaArriba(desde: string, nombre: string): string | undefined {
  let dir = path.resolve(desde);
  for (let i = 0; i < 8; i++) {
    const candidato = path.join(dir, nombre);
    if (fs.existsSync(candidato)) return candidato;
    const padre = path.dirname(dir);
    if (padre === dir) break;
    dir = padre;
  }
  return undefined;
}

/**
 * Ruta esperada del archivo `.env` en la raíz del monorepo.
 */
export function obtenerRutaEnvMonorepo(): string {
  const aqui = path.dirname(fileURLToPath(import.meta.url));
  const raizDesdeModulo = path.resolve(aqui, '../../../../..');
  const workspace = buscarHaciaArriba(raizDesdeModulo, 'pnpm-workspace.yaml');
  const raiz = workspace ? path.dirname(workspace) : raizDesdeModulo;
  return path.join(raiz, '.env');
}

/**
 * Mensaje de arranque cuando falta `PROJECTS_ROOT`, indicando ruta del `.env`
 * en la raíz del monorepo y ejemplos para Linux/macOS y Windows.
 */
export function formatearMensajeFaltaProjectsRoot(rutaEnv = obtenerRutaEnvMonorepo()): string {
  return [
    '[Abyssan] PROJECTS_ROOT no está configurado.',
    `Define PROJECTS_ROOT en el archivo .env de la raíz del monorepo: ${rutaEnv}`,
    'Si todavía no existe, copia .env.example a .env y define una ruta válida:',
    '  Linux/macOS: PROJECTS_ROOT=/home/usuario/proyectos',
    '  Windows:     PROJECTS_ROOT=C:\\Users\\usuario\\proyectos',
  ].join('\n');
}

export type ResultadoValidacionProjectsRoot =
  | { valido: true; ruta: string }
  | { valido: false; mensaje: string };

/**
 * Valida en el arranque que `PROJECTS_ROOT` no esté vacío, exista en disco y sea un directorio.
 */
export function validarProjectsRootArranque(
  valor = process.env.PROJECTS_ROOT,
  rutaEnv = obtenerRutaEnvMonorepo()
): ResultadoValidacionProjectsRoot {
  const recortado = valor?.trim();
  if (!recortado) {
    return { valido: false, mensaje: formatearMensajeFaltaProjectsRoot(rutaEnv) };
  }

  const ruta = path.resolve(recortado);
  let stat: fs.Stats;
  try {
    stat = fs.statSync(ruta);
  } catch {
    return {
      valido: false,
      mensaje: [
        `[Abyssan] PROJECTS_ROOT no existe o no es accesible: ${ruta}`,
        `Verifica el valor de PROJECTS_ROOT en ${rutaEnv} o crea el directorio antes de arrancar el servidor.`,
      ].join('\n'),
    };
  }

  if (!stat.isDirectory()) {
    return {
      valido: false,
      mensaje: [
        `[Abyssan] PROJECTS_ROOT debe ser un directorio, pero la ruta apunta a un archivo: ${ruta}`,
        `Corrige PROJECTS_ROOT en ${rutaEnv} para que apunte a una carpeta existente.`,
      ].join('\n'),
    };
  }

  return { valido: true, ruta };
}

/**
 * Carga `.env` de la raíz del monorepo sin pisar variables ya definidas.
 */
export function cargarEntorno(): void {
  const aqui = path.dirname(fileURLToPath(import.meta.url));
  const candidatos = [
    buscarHaciaArriba(process.cwd(), '.env'),
    buscarHaciaArriba(aqui, '.env'),
    path.resolve(process.cwd(), '../../.env'),
    obtenerRutaEnvMonorepo(),
  ];
  for (const ruta of candidatos) {
    if (ruta && fs.existsSync(ruta)) {
      aplicarArchivoEnv(ruta);
    }
  }
}
