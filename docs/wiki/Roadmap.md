# Roadmap

Contraste del plan de producto con el código actual de Abyssan. **Puede cambiar.** No hay fechas de entrega ni porcentajes de avance verificables; las duraciones del plan son semanas-persona de trabajo enfocado, no un calendario.

## Cómo leer el estado

| Etiqueta | Significado aquí |
|----------|------------------|
| Disponible | Hay implementación comprobable en API y UI |
| Parcial | El código cubre solo una parte del bloque; lo restante sigue pendiente |
| Planificado | En el horizonte del plan, aún no implementado |
| Fuera del horizonte cercano | Explícitamente fuera (IA, cloud, etc.) |

## Resumen por fase (Fases 0–6)

| Fase | Nombre | Estado |
|------|--------|--------|
| **Fase 0** | Higiene | Disponible |
| **Fase 1** | Daily Driver | Disponible |
| **Fase 2** | Power | Parcial |
| **Fase 3** | Forjas | Disponible |
| **Fase 4** | Identidad | En curso (4.0–4.3 disponibles; 4.4 parcial) |
| **Fase 5** | Superficie | Planificado |
| **Fase 6** | Plataforma | Parcial (`docker-compose.prod.yml` disponible; resto planificado) |

## Fase 0 — Higiene (Disponible)

Un solo `.env`, un único cliente HTTP (`HttpGitApi`), envelope `{ exito }`, suite de tests verdes, Docker Compose en lectura-escritura e identidad visual de **Abyssan**.

## Fase 1 — Daily Driver (Disponible)

Clone/init, discard con confirmación, resolución de conflictos 3-way, CRUD y renombrado de ramas, fetch/pull/push, tags, remotos, undo mínimo y grafo DAG virtualizado.

## Fase 2 — Power (Parcial)

Disponibles: paleta de comandos (`Ctrl+Shift+P`), gestión de stash y comparación de ramas.

**Pendiente de esta fase:**

- Stage por hunk y por línea (no hay API).
- Blame (no implementado).
- Rebase visual interactivo (solo existe `pull --rebase`).
- Push con `--force-with-lease` (no está en `SimpleGitAdapter.push`).

## Fase 3 — Forjas (Disponible)

OAuth para GitHub y GitLab, almacenamiento cifrado de credenciales en disco, listado/creación de pull/merge requests, diff y checkout de ramas de solicitud, además de PAT para push HTTPS en Docker. Una forja caída no bloquea Git local. Profundizar en issues, boards o CI pixel-perfect queda fuera del recorte.

## Fase 4 — Identidad (En curso)

| Slice | Estado en código |
|-------|------------------|
| 4.0 Cola (`OperationManager`), `realpath`, rate limit, auditoría, confirmación contextual | Disponible |
| 4.1 Preview HTTP (`PreviewResultado`) | Disponible — contrato común + merge en sandbox aislado + UI explicación/cambios/riesgos; reset/cherry-pick/revert reutilizan el shape; rebase/force-push **fuera del contrato** (400) |
| 4.2 Journal persistente + timeline + snapshots | Disponible — el reset se recupera con `refs/abyssan/recovery/<id>` en el repo |
| 4.3 Explain Mode | Disponible (plantillas estáticas, modo aprendizaje) |
| 4.4 Grafo `merge-base`, HEAD real (`%D`) y highlight de camino | Parcial — HEAD real, `merge-base` y semántica cableados; highlight visual completo de camino en curso |
| 4.U UI/UX | Disponible — confirmación contextual + preview, paleta oscura oficial y modal de error de conexión |

## Fase 5 — Superficie (Planificado)

| Ítem | Estado |
|------|--------|
| Worktrees bajo `PROJECTS_ROOT` | Planificado |
| Multi-tab de repositorios | Planificado |
| PR/MR como contexto de rama (badge en la rama actual) | Planificado (hoy hay modal de forjas, no contexto embebido en el grafo) |

## Fase 6 — Plataforma (Parcial / Después)

| Ítem | Estado |
|------|--------|
| `docker-compose.prod.yml` | Disponible (sin usuarios/roles) |
| Usuarios/roles (Admin, Developer, Read-only) | Planificado, solo si hay LAN compartida real |
| Tauri | Opcional / planificado |
| Plugins sandbox | Último tramo de Fase 6 |

## Fuera del norte cercano

IA / LLM, LFS, submódulos, GPG, GitKraken Cloud/Boards/Insights/Teams, hosting de repositorios.

## Documento vivo

Cuando un slice se mergea, actualiza esta página y la tabla de Roadmap en el `README.md`. Si discrepan, gana lo que hace el código.

## Siguiente

- [Home](./Home.md)
- [README principal](../../README.md)
