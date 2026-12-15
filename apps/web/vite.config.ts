import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = dirname(fileURLToPath(import.meta.url));

function extraerOrigenSeguro(valor?: string): string | null {
  if (!valor) return null;
  try {
    return new URL(valor).origin;
  } catch {
    return null;
  }
}

export function construirCspSpa(esDev: boolean): string {
  const origenesConexion = new Set<string>([
    "'self'",
    'http://localhost:3001',
    'http://127.0.0.1:3001',
    'ws://localhost:3001',
    'ws://127.0.0.1:3001',
  ]);

  if (esDev) {
    origenesConexion.add('http://localhost:5174');
    origenesConexion.add('http://127.0.0.1:5174');
    origenesConexion.add('ws://localhost:5174');
    origenesConexion.add('ws://127.0.0.1:5174');
  }

  for (const candidato of [process.env.VITE_API_URL, process.env.VITE_WS_URL]) {
    const origen = extraerOrigenSeguro(candidato);
    if (origen) origenesConexion.add(origen);
  }

  // En dev Vite inyecta el preámbulo inline de React Fast Refresh; en preview/prod no hace falta.
  const scriptSrc = esDev ? "'self' 'unsafe-inline'" : "'self'";

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data:",
    `connect-src ${Array.from(origenesConexion).join(' ')}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': resolve(raiz, 'src'),
    },
  },
  server: {
    port: 5174,
    host: '127.0.0.1',
    headers: {
      'Content-Security-Policy': construirCspSpa(true),
      'X-Content-Type-Options': 'nosniff',
    },
  },
  preview: {
    headers: {
      'Content-Security-Policy': construirCspSpa(false),
      'X-Content-Type-Options': 'nosniff',
    },
  },
});
