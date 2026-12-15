import { useCallback, useEffect, useRef, useState } from 'react';
import {
  API_URL_BASE,
  ErrorHttpApi,
  ErrorRedApi,
  esErrorNoAutorizadoApi,
  esErrorRedApi,
  esErrorServidorApi,
  httpGitApi,
  mensajeErrorConexion,
} from '../../infrastructure/api/HttpGitApi.js';

function mensajeErrorGenericoServidor(err: unknown): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'El servidor de Abyssan devolvió un error inesperado. Intenta de nuevo en unos momentos.';
}

export function useSesionInstancia() {
  const [lista, setLista] = useState(false);
  const [requiereToken, setRequiereToken] = useState(false);
  const [errorConexion, setErrorConexion] = useState<string | null>(null);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const solicitudIdRef = useRef(0);
  const montadoRef = useRef(true);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);

  const aplicarError = useCallback((err: unknown, conToken: boolean) => {
    if (esErrorNoAutorizadoApi(err)) {
      const mensaje = err instanceof Error ? err.message : 'No se pudo abrir la sesión';
      const es403 = err instanceof ErrorHttpApi && err.status === 403;
      setError(conToken || es403 ? mensaje : null);
      setErrorConexion(null);
      setErrorServidor(null);
      setRequiereToken(true);
      setLista(false);
      return;
    }

    if (esErrorRedApi(err)) {
      const mensajeRed =
        err instanceof ErrorRedApi ? err.message : mensajeErrorConexion(API_URL_BASE);
      setError(null);
      setRequiereToken(false);
      setErrorServidor(null);
      setErrorConexion(mensajeRed);
      setLista(false);
      return;
    }

    // 5xx y otros errores HTTP no autenticados muestran un error genérico (no "servidor inaccesible").
    const detalleServidor = esErrorServidorApi(err)
      ? mensajeErrorGenericoServidor(err)
      : err instanceof Error && err.message
        ? err.message
        : 'Error inesperado al consultar la sesión de Abyssan.';
    setError(null);
    setRequiereToken(false);
    setErrorConexion(null);
    setErrorServidor(detalleServidor);
    setLista(false);
  }, []);

  const abrir = useCallback(
    async (token?: string) => {
      const id = ++solicitudIdRef.current;
      setCargando(true);
      setError(null);
      try {
        const estado = await httpGitApi.abrirSesion(token);
        if (!montadoRef.current || solicitudIdRef.current !== id) return false;
        setErrorConexion(null);
        setErrorServidor(null);
        setRequiereToken(Boolean(estado.requiereToken) && !estado.activa);
        setLista(Boolean(estado.activa));
        return estado.activa;
      } catch (err) {
        if (!montadoRef.current || solicitudIdRef.current !== id) return false;
        aplicarError(err, Boolean(token));
        return false;
      } finally {
        if (montadoRef.current && solicitudIdRef.current === id) {
          setCargando(false);
        }
      }
    },
    [aplicarError],
  );

  const reintentar = useCallback(async () => {
    const id = ++solicitudIdRef.current;
    setCargando(true);
    setError(null);
    // Conserva errorConexion/errorServidor mientras reintenta para evitar parpadeo del modal.
    try {
      const estado = await httpGitApi.obtenerEstadoSesion();
      if (!montadoRef.current || solicitudIdRef.current !== id) return;
      if (estado.activa) {
        setLista(true);
        setRequiereToken(false);
        setErrorConexion(null);
        setErrorServidor(null);
        return;
      }
      if (estado.requiereToken) {
        setRequiereToken(true);
        setErrorConexion(null);
        setErrorServidor(null);
        setLista(false);
        return;
      }
      await abrir();
    } catch (err) {
      if (!montadoRef.current || solicitudIdRef.current !== id) return;
      aplicarError(err, false);
    } finally {
      if (montadoRef.current && solicitudIdRef.current === id) {
        setCargando(false);
      }
    }
  }, [abrir, aplicarError]);

  useEffect(() => {
    void reintentar();
  }, [reintentar]);

  return {
    lista,
    requiereToken,
    errorConexion,
    errorServidor,
    apiUrl: API_URL_BASE,
    cargando,
    error,
    abrir,
    reintentar,
  };
}
