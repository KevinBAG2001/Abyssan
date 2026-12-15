// Utilidades puras para fechas cortas relativas y formato completo para tooltips.

const SEGUNDO_MS = 1_000;
const MINUTO_MS = 60 * SEGUNDO_MS;
const HORA_MS = 60 * MINUTO_MS;
const DIA_MS = 24 * HORA_MS;
const SEMANA_MS = 7 * DIA_MS;
const MES_MS = 30 * DIA_MS;
const ANIO_MS = 365 * DIA_MS;

const formateadorCompleto = new Intl.DateTimeFormat('es', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const formateadorCorto = new Intl.DateTimeFormat('es', {
  day: 'numeric',
  month: 'short',
});

const formateadorCortoAnio = new Intl.DateTimeFormat('es', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function parsearFecha(entrada: string | Date | null | undefined): Date | null {
  if (!entrada) return null;
  const fecha = entrada instanceof Date ? entrada : new Date(entrada);
  if (Number.isNaN(fecha.getTime())) return null;
  return fecha;
}

/**
 * Devuelve una fecha corta relativa en español, pensada para mostrarse en una sola línea.
 * Ejemplos: "ahora", "hace 5 min", "hace 2 h", "hace 3 d", "hace 2 sem", "hace 1 mes", "hace 2 años".
 */
export function formatearFechaRelativa(
  entrada: string | Date | null | undefined,
  ahora: Date | number = Date.now(),
): string {
  const fecha = parsearFecha(entrada);
  if (!fecha) return '—';

  const ahoraMs = ahora instanceof Date ? ahora.getTime() : ahora;
  const diffMs = ahoraMs - fecha.getTime();

  if (diffMs < 0) {
    if (Math.abs(diffMs) < MINUTO_MS) return 'ahora';
    const mismoAnio = fecha.getFullYear() === new Date(ahoraMs).getFullYear();
    return (mismoAnio ? formateadorCorto : formateadorCortoAnio).format(fecha);
  }

  if (diffMs < 45 * SEGUNDO_MS) return 'ahora';
  if (diffMs < HORA_MS) {
    const minutos = Math.max(1, Math.round(diffMs / MINUTO_MS));
    return `hace ${minutos} min`;
  }
  if (diffMs < DIA_MS) {
    const horas = Math.floor(diffMs / HORA_MS);
    return `hace ${horas} h`;
  }
  if (diffMs < SEMANA_MS) {
    const dias = Math.floor(diffMs / DIA_MS);
    return `hace ${dias} d`;
  }
  if (diffMs < MES_MS) {
    const semanas = Math.floor(diffMs / SEMANA_MS);
    return `hace ${semanas} sem`;
  }
  if (diffMs < ANIO_MS) {
    const meses = Math.max(1, Math.floor(diffMs / MES_MS));
    return meses === 1 ? 'hace 1 mes' : `hace ${meses} meses`;
  }

  const anios = Math.max(1, Math.floor(diffMs / ANIO_MS));
  return anios === 1 ? 'hace 1 año' : `hace ${anios} años`;
}

/**
 * Devuelve la fecha completa en español para mostrar en atributos `title` o fichas de detalle.
 */
export function formatearFechaCompleta(entrada: string | Date | null | undefined): string {
  const fecha = parsearFecha(entrada);
  if (!fecha) return '';
  return formateadorCompleto.format(fecha);
}
