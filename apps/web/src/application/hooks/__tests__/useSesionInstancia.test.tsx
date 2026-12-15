import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useSesionInstancia } from '../useSesionInstancia';
import { CapasEstadoApp } from '../../../components/app/CapasEstadoApp';
import {
  API_URL_BASE,
  ErrorHttpApi,
  ErrorRedApi,
  esErrorNoAutorizadoApi,
  esErrorRedApi,
  esErrorServidorApi,
  httpGitApi,
} from '../../../infrastructure/api/HttpGitApi';
import { WebSocketClient } from '../../../services/websocket';

function EscenarioSesion() {
  const sesion = useSesionInstancia();
  return (
    <div>
      <span data-testid="estado-sesion">{sesion.lista ? 'lista' : 'pendiente'}</span>
      <CapasEstadoApp
        toast={null}
        requiereToken={sesion.requiereToken}
        errorConexion={sesion.errorConexion}
        errorServidor={sesion.errorServidor}
        apiUrl={sesion.apiUrl}
        sesionLista={sesion.lista}
        sesionCargando={sesion.cargando}
        sesionError={sesion.error}
        onAbrirSesion={sesion.abrir}
        onReintentarConexion={sesion.reintentar}
        explicacion={null}
        onCerrarExplicacion={() => undefined}
        timelineAbierta={false}
        journal={[]}
        loading={false}
        onCerrarTimeline={() => undefined}
        onDeshacer={() => undefined}
        identidadAbierta={false}
        repoPath={null}
        onCerrarIdentidad={() => undefined}
        onIdentidadGuardada={() => undefined}
        onError={() => undefined}
      />
    </div>
  );
}

function respuestaJson(status: number, cuerpo: unknown): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Flujo de sesión y error de conexión (red caída vs 401/403 vs 5xx)', () => {
  const fetchOriginal = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    globalThis.fetch = fetchOriginal;
  });

  it('clasifica fallo de red como ErrorRedApi, 401/403 como no autorizado y 5xx como error de servidor', async () => {
    globalThis.fetch = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(httpGitApi.obtenerEstadoSesion()).rejects.toBeInstanceOf(ErrorRedApi);

    expect(esErrorRedApi(new ErrorRedApi())).toBe(true);
    expect(esErrorRedApi(new TypeError('Failed to fetch'))).toBe(true);
    expect(esErrorRedApi(new ErrorHttpApi('Bad Gateway', 502))).toBe(false);
    expect(esErrorRedApi(new ErrorHttpApi('Service Unavailable', 503))).toBe(false);
    expect(esErrorRedApi(new ErrorHttpApi('Internal Server Error', 500))).toBe(false);

    expect(esErrorNoAutorizadoApi(new ErrorHttpApi('No autorizado', 401, true))).toBe(true);
    expect(esErrorNoAutorizadoApi(new ErrorHttpApi('Origen no permitido', 403))).toBe(true);
    expect(esErrorServidorApi(new ErrorHttpApi('Error interno', 500))).toBe(true);
    expect(esErrorServidorApi(new ErrorHttpApi('Bad Gateway', 502))).toBe(true);

    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      respuestaJson(401, {
        exito: false,
        mensaje: 'Token de instancia requerido',
        datos: null,
        meta: { requiereToken: true },
      }),
    );

    try {
      await httpGitApi.abrirSesion('token-malo');
      expect.unreachable('Debió lanzar ErrorHttpApi');
    } catch (err) {
      expect(err).toBeInstanceOf(ErrorHttpApi);
      expect((err as ErrorHttpApi).status).toBe(401);
      expect((err as ErrorHttpApi).requiereToken).toBe(true);
    }
  });

  it('cuando el API está caído muestra error de conexión con URL y botón Reintentar sin pedir token', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(
        respuestaJson(200, {
          exito: true,
          mensaje: 'Sesión activa',
          datos: { activa: true, requiereToken: false, expiraEnMs: null },
        }),
      );
    globalThis.fetch = fetchMock;

    render(<EscenarioSesion />);

    await waitFor(() => {
      expect(screen.getByText('Servidor de Abyssan inaccesible')).toBeTruthy();
    });

    expect(screen.getByText(API_URL_BASE)).toBeTruthy();
    expect(screen.getAllByText(/pnpm dev:server/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/PROJECTS_ROOT/i).length).toBeGreaterThan(0);
    expect(screen.queryByText('Token de instancia')).toBeNull();
    expect(screen.queryByLabelText('Token')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Reintentar/i }));

    await waitFor(() => {
      expect(screen.getByTestId('estado-sesion').textContent).toBe('lista');
    });
    expect(screen.queryByText('Servidor de Abyssan inaccesible')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('evita el parpadeo del modal de error de conexión mientras el reintento está en curso', async () => {
    let resolverReintento!: (res: Response) => void;
    const promesaPendiente = new Promise<Response>((resolver) => {
      resolverReintento = resolver;
    });

    globalThis.fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockReturnValueOnce(promesaPendiente);

    render(<EscenarioSesion />);

    await waitFor(() => {
      expect(screen.getByText('Servidor de Abyssan inaccesible')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Reintentar/i }));

    // Durante el reintento el modal permanece montado y sin overlay intermedio "Abriendo sesión…".
    await waitFor(() => {
      const boton = screen.getByRole('button', { name: /Reintentando/i }) as HTMLButtonElement;
      expect(boton.disabled).toBe(true);
    });
    expect(screen.getByText('Servidor de Abyssan inaccesible')).toBeTruthy();
    expect(screen.queryByText('Abriendo sesión…')).toBeNull();

    resolverReintento(
      respuestaJson(200, {
        exito: true,
        mensaje: 'Sesión activa',
        datos: { activa: true, requiereToken: false, expiraEnMs: null },
      }),
    );

    await waitFor(() => {
      expect(screen.getByTestId('estado-sesion').textContent).toBe('lista');
    });
    expect(screen.queryByText('Servidor de Abyssan inaccesible')).toBeNull();
  });

  it('cuando el API responde 401 / requiereToken en bind no loopback muestra el modal de token', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        respuestaJson(200, {
          exito: true,
          mensaje: 'Sesión requerida',
          datos: { activa: false, requiereToken: true, expiraEnMs: null },
        }),
      )
      .mockResolvedValueOnce(
        respuestaJson(401, {
          exito: false,
          mensaje: 'Token de instancia requerido',
          datos: null,
          meta: { requiereToken: true },
        }),
      )
      .mockResolvedValueOnce(
        respuestaJson(200, {
          exito: true,
          mensaje: 'Sesión abierta',
          datos: { activa: true, requiereToken: false, expiraEnMs: 60000 },
        }),
      );
    globalThis.fetch = fetchMock;

    render(<EscenarioSesion />);

    await waitFor(() => {
      expect(screen.getByText('Token de instancia')).toBeTruthy();
    });
    expect(screen.queryByText('Servidor de Abyssan inaccesible')).toBeNull();

    const input = screen.getByLabelText('Token');
    fireEvent.change(input, { target: { value: 'clave-erronea' } });
    fireEvent.click(screen.getByRole('button', { name: 'Abrir sesión' }));

    await waitFor(() => {
      expect(screen.getByText(/exige el token de operador/i)).toBeTruthy();
    });
    expect(screen.getByText('Token de instancia')).toBeTruthy();
    expect(screen.queryByText('Servidor de Abyssan inaccesible')).toBeNull();

    fireEvent.change(input, { target: { value: 'clave-correcta' } });
    fireEvent.click(screen.getByRole('button', { name: 'Abrir sesión' }));

    await waitFor(() => {
      expect(screen.getByTestId('estado-sesion').textContent).toBe('lista');
    });
    expect(screen.queryByText('Token de instancia')).toBeNull();
  });

  it('muestra el modal de token si GET /api/sesion responde 401 o 403 directamente', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      respuestaJson(401, {
        exito: false,
        mensaje: 'Token de instancia requerido',
        datos: null,
        meta: { requiereToken: true },
      }),
    );

    render(<EscenarioSesion />);

    await waitFor(() => {
      expect(screen.getByText('Token de instancia')).toBeTruthy();
    });
    expect(screen.queryByText('Servidor de Abyssan inaccesible')).toBeNull();

    cleanup();

    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      respuestaJson(403, {
        exito: false,
        mensaje: 'Origen no permitido',
        datos: null,
      }),
    );

    render(<EscenarioSesion />);

    await waitFor(() => {
      expect(screen.getByText('Token de instancia')).toBeTruthy();
    });
    expect(screen.getByText(/origen de esta petición no está permitido/i)).toBeTruthy();
    expect(screen.queryByText('Servidor de Abyssan inaccesible')).toBeNull();
    expect(screen.queryByText('Error del servidor de Abyssan')).toBeNull();
  });

  it('muestra un error genérico del servidor ante respuestas 5xx en lugar de servidor inaccesible', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        respuestaJson(500, {
          exito: false,
          mensaje: 'Fallo interno al validar sesión',
          datos: null,
        }),
      )
      .mockResolvedValueOnce(
        respuestaJson(503, {
          exito: false,
          mensaje: 'Servicio temporalmente no disponible',
          datos: null,
        }),
      )
      .mockResolvedValueOnce(
        respuestaJson(200, {
          exito: true,
          mensaje: 'Sesión activa',
          datos: { activa: true, requiereToken: false, expiraEnMs: null },
        }),
      );
    globalThis.fetch = fetchMock;

    render(<EscenarioSesion />);

    await waitFor(() => {
      expect(screen.getByText('Error del servidor de Abyssan')).toBeTruthy();
    });
    expect(screen.getByText('Fallo interno al validar sesión')).toBeTruthy();
    expect(screen.queryByText('Servidor de Abyssan inaccesible')).toBeNull();
    expect(screen.queryByText('Token de instancia')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Reintentar/i }));

    await waitFor(() => {
      expect(screen.getByText('Servicio temporalmente no disponible')).toBeTruthy();
    });
    expect(screen.getByText('Error del servidor de Abyssan')).toBeTruthy();
    expect(screen.queryByText('Servidor de Abyssan inaccesible')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Reintentar/i }));

    await waitFor(() => {
      expect(screen.getByTestId('estado-sesion').textContent).toBe('lista');
    });
    expect(screen.queryByText('Error del servidor de Abyssan')).toBeNull();
  });

  it('si el servidor se cae al enviar el token cambia al estado de error de conexión', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        respuestaJson(200, {
          exito: true,
          mensaje: 'Sesión requerida',
          datos: { activa: false, requiereToken: true, expiraEnMs: null },
        }),
      )
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));

    render(<EscenarioSesion />);

    await waitFor(() => {
      expect(screen.getByText('Token de instancia')).toBeTruthy();
    });

    fireEvent.change(screen.getByLabelText('Token'), { target: { value: 'mi-token' } });
    fireEvent.click(screen.getByRole('button', { name: 'Abrir sesión' }));

    await waitFor(() => {
      expect(screen.getByText('Servidor de Abyssan inaccesible')).toBeTruthy();
    });
    expect(screen.queryByText('Token de instancia')).toBeNull();
  });

  it('HttpGitApi usa credentials: include y no envía cabecera Authorization tras abrir sesión', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        respuestaJson(200, {
          exito: true,
          mensaje: 'Sesión abierta',
          datos: { activa: true, requiereToken: false, expiraEnMs: 60000 },
        }),
      )
      .mockResolvedValueOnce(
        respuestaJson(200, {
          exito: true,
          mensaje: 'ok',
          datos: [],
        }),
      );
    globalThis.fetch = fetchMock;

    await httpGitApi.abrirSesion('token-lan');
    await httpGitApi.getRepos();

    const [, initRepos] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(initRepos.credentials).toBe('include');
    const cabeceras = new Headers(initRepos.headers);
    expect(cabeceras.get('Authorization')).toBeNull();
  });

  it('WebSocketClient no envía mensaje AUTH al abrir conexión (usa cookie HttpOnly del handshake)', () => {
    const enviados: string[] = [];
    const wsOriginal = globalThis.WebSocket;
    const estadoWs: { onopen: (() => void) | null } = { onopen: null };

    class WebSocketFalso {
      static readonly CONNECTING = 0;
      static readonly OPEN = 1;
      readyState = WebSocketFalso.OPEN;
      onmessage: ((e: { data: string }) => void) | null = null;
      onclose: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set onopen(cb: (() => void) | null) {
        estadoWs.onopen = cb;
      }
      send(dato: string) {
        enviados.push(dato);
      }
      close() {
        this.readyState = 3;
      }
    }

    globalThis.WebSocket = WebSocketFalso as unknown as typeof WebSocket;

    try {
      const cliente = new WebSocketClient();
      cliente.watchRepo('/proyectos/demo');
      cliente.connect();
      estadoWs.onopen?.();

      const mensajes = enviados.map((m) => JSON.parse(m) as { type: string });
      expect(mensajes.some((m) => m.type === 'AUTH')).toBe(false);
      expect(mensajes).toEqual([{ type: 'WATCH_REPO', repoPath: '/proyectos/demo' }]);
    } finally {
      globalThis.WebSocket = wsOriginal;
    }
  });
});
