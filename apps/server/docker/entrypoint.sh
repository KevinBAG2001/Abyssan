#!/bin/sh
# Arranque del API en Docker (desarrollo).
# Ajusta permisos de ABYSSAN_HOME, declara safe.directory solo sobre PROJECTS_ROOT
# y baja siempre privilegios al usuario `node` sin quedarse como root.
set -e

raiz_git="${PROJECTS_ROOT:-/workspace/proyectos}"
home_abyssan="${ABYSSAN_HOME:-/abyssan-home}"
git config --system --add safe.directory "$raiz_git" >/dev/null 2>&1 || true

probar_escritura() {
  dir="$1"
  [ -d "$dir" ] || return 1
  f="$dir/.abyssan-wprobe-$$"
  if su-exec node sh -c "touch \"$f\"" 2>/dev/null; then
    rm -f "$f"
    return 0
  fi
  rm -f "$f" 2>/dev/null || true
  return 1
}

if [ "$(id -u)" = "0" ]; then
  if ! command -v su-exec >/dev/null 2>&1; then
    echo "[Abyssan] Error: su-exec no está disponible; se rehúsa ejecutar el API como root." >&2
    exit 1
  fi

  mkdir -p "$home_abyssan"
  chown -R node:node "$home_abyssan" 2>/dev/null || true

  if [ -d "$raiz_git" ]; then
    if ! probar_escritura "$raiz_git"; then
      echo "[Abyssan] Aviso: $raiz_git no es escribible por node; el API igualmente corre como node (ajusta permisos del volumen o usa pnpm dev:server en el host)." >&2
    fi
  fi

  exec su-exec node "$@"
fi

exec "$@"
