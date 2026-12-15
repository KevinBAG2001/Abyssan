import {
  cargarEntorno,
  validarProjectsRootArranque,
} from './infrastructure/seguridad/cargarEntorno.js';
import http from 'http';
import { adjuntarWebSocket } from './infrastructure/ws/adjuntarWebSocket.js';
import { obtenerBindHost, validarConfiguracionToken } from './infrastructure/seguridad/tokenInstancia.js';
import { listarOrigenesPermitidos } from './infrastructure/seguridad/origenesPermitidos.js';
import { aplicarIdentidadGitHost } from './infrastructure/git/aplicarIdentidadGitHost.js';
import { crearAppHttp } from './interfaces/http/crearAppHttp.js';

cargarEntorno();
if (!process.env.GIT_TERMINAL_PROMPT) {
  process.env.GIT_TERMINAL_PROMPT = '0';
}

const PORT = Number(process.env.PORT) || 3001;
const BIND_HOST = obtenerBindHost();

validarConfiguracionToken();

const validacionProjectsRoot = validarProjectsRootArranque();
if (!validacionProjectsRoot.valido) {
  console.error(validacionProjectsRoot.mensaje);
  process.exit(1);
}

const app = crearAppHttp();
const server = http.createServer(app);
adjuntarWebSocket(server);

async function arrancar(): Promise<void> {
  try {
    const aplicada = await aplicarIdentidadGitHost();
    if (aplicada) {
      console.log('[Abyssan] Identidad git del host aplicada (solo user.name / user.email).');
    }
  } catch (err: unknown) {
    const detalle = err instanceof Error ? err.message : String(err);
    console.error('[Abyssan] No se pudo aplicar la identidad git del host:', detalle);
  }

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[Abyssan] Puerto ${PORT} ocupado en ${BIND_HOST}. ` +
          'Docker (abyssan-server) y `pnpm dev` / `pnpm dev:server` no pueden escuchar a la vez. ' +
          'Deja solo uno: `docker compose stop server` o no lances el API nativo.'
      );
      process.exit(1);
    }
    console.error('[Abyssan] Error del servidor HTTP:', err.message);
    process.exit(1);
  });

  server.listen(PORT, BIND_HOST, () => {
    console.log(`[Abyssan] API en http://${BIND_HOST}:${PORT}`);
    console.log(`[Abyssan] WebSocket en ws://${BIND_HOST}:${PORT}`);
    console.log(`[Abyssan] CORS: ${listarOrigenesPermitidos().join(', ')}`);
  });
}

void arrancar();
