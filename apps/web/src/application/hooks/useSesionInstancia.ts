import { useCallback, useEffect, useRef, useState } from 'react';
import {
  API_URL_BASE,
  ErrorRedApi,
  esErrorNoAutorizadoApi,
  esErrorRedApi,
  httpGitApi,
  mensajeErrorConexion,
} from '../../infrastructure/api/HttpGitApi.js';

export function useSesionInstancia() {
  const [lista, setLista] = useState(false);
  const [requiereToken, setRequiereToken] = useState(false);
  const [errorConexion, setErrorConexion] = useState<string | null>(null);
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

  const abrir = useCallback(async (token?: string) => {
    const id = ++solicitudIdRef.current;
    setCargando(true);
    setError(null);
    setErrorConexion(null);
    try {
      const estado = await httpGitApi.abrirSesion(token);
      if (!montadoRef.current || solicitudIdRef.current !== id) return false;
      setRequiereToken(Boolean(estado.requiereToken) && !estado.activa);
      setLista(Boolean(estado.activa));
      return estado.activa;
    } catch (err) {
      if (!montadoRef.current || solicitudIdRef.current !== id) return false;
      if (esErrorNoAutorizadoApi(err)) {
        const mensaje = err instanceof Error ? err.message : 'No se pudo abrir la sesión';
        setError(token ? mensaje : null);
        setErrorConexion(null);
        setRequiereToken(true);
        setLista(false);
        return false;
      }
      const mensajeRed =
        err instanceof ErrorRedApi
          ? err.message
          : esErrorRedApi(err)
            ? mensajeErrorConexion(API_URL_BASE)
            : err instanceof Error
              ? err.message
              : mensajeErrorConexion(API_URL_BASE);
      setError(null);
      setRequiereToken(false);
      setErrorConexion(mensajeRed);
      setLista(false);
      return false;
    } finally {
      if (montadoRef.current && solicitudIdRef.current === id) {
        setCargando(false);
      }
    }
  }, []);

  const reintentar = useCallback(async () => {
    const id = ++solicitudIdRef.current;
    setCargando(true);
    setError(null);
    setErrorConexion(null);
    try {
      const estado = await httpGitApi.obtenerEstadoSesion();
      if (!montadoRef.current || solicitudIdRef.current !== id) return;
      if (estado.activa) {
        setLista(true);
        setRequiereToken(false);
        setErrorConexion(null);
        return;
      }
      if (estado.requiereToken) {
        setRequiereToken(true);
        setErrorConexion(null);
        setLista(false);
        return;
      }
      await abrir();
    } catch (err) {
      if (!montadoRef.current || solicitudIdRef.current !== id) return;
      if (esErrorNoAutorizadoApi(err)) {
        setRequiereToken(true);
        setErrorConexion(null);
        setLista(false);
        return;
      }
      const mensajeRed =
        err instanceof ErrorRedApi
          ? err.message
          : esErrorRedApi(err)
            ? mensajeErrorConexion(API_URL_BASE)
            : err instanceof Error
              ? err.message
              : mensajeErrorConexion(API_URL_BASE);
      setRequiereToken(false);
      setErrorConexion(mensajeRed);
      setLista(false);
    } finally {
      if (montadoRef.current && solicitudIdRef.current === id) {
        setCargando(false);
      }
    }
  }, [abrir]);

  useEffect(() => {
    void reintentar();
  }, [reintentar]);

  return {
    lista,
    requiereToken,
    errorConexion,
    apiUrl: API_URL_BASE,
    cargando,
    error,
    abrir,
    reintentar,
  };
}
