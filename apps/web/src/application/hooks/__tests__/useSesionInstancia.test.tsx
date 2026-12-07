import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useSesionInstancia } from '../useSesionInstancia';
import { CapasEstadoApp } from '../../../components/app/CapasEstadoApp';
import {
  API_URL_BASE,
  ErrorHttpApi,
  ErrorRedApi,
  httpGitApi,
} from '../../../infrastructure/api/HttpGitApi';

function EscenarioSesion() {
  const sesion = useSesionInstancia();
  return (
    <div>
      <span data-testid="estado-sesion">{sesion.lista ? 'lista' : 'pendiente'}</span>
      <CapasEstadoApp
        toast={null}
        requiereToken={sesion.requiereToken}
        errorConexion={sesion.errorConexion}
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

describe('Flujo de sesión y error de conexión (red caída vs 401)', () => {
  const fetchOriginal = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    globalThis.fetch = fetchOriginal;
  });

  it('clasifica fallo de red en HttpGitApi como ErrorRedApi y 401 como ErrorHttpApi', async () => {
    globalThis.fetch = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(httpGitApi.obtenerEstadoSesion()).rejects.toBeInstanceOf(ErrorRedApi);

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

  it('cuando el API responde 401 / requiereToken en bind no loopback muestra el modal de token', async () => {
    const fetchMock = vi
      .fn()
      // Primer chequeo: el servidor exige token
      .mockResolvedValueOnce(
        respuestaJson(200, {
          exito: true,
          mensaje: 'Sesión requerida',
          datos: { activa: false, requiereToken: true, expiraEnMs: null },
        }),
      )
      // Primer intento con token inválido: 401 real
      .mockResolvedValueOnce(
        respuestaJson(401, {
          exito: false,
          mensaje: 'Token de instancia requerido',
          datos: null,
          meta: { requiereToken: true },
        }),
      )
      // Segundo intento con token válido: 200
      .mockResolvedValueOnce(
        respuestaJson(200, {
          exito: true,
          mensaje: 'Sesión abierta',
          datos: { activa: true, idSesion: 'sesion-ok', requiereToken: false, expiraEnMs: 60000 },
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

  it('muestra el modal de token si GET /api/sesion responde 401 directamente', async () => {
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
});
