# Operaciones Git

Clasificación de operaciones **encontradas en** `GitUseCases`, `SimpleGitAdapter` y la UI (`useMutacionesGit`). La confirmación, cuando existe, es **solo de interfaz**; la API no exige un campo de confirmación salvo `confirmarRemoto` en amend.

Leyenda: **Disponible** (ruta + caso de uso), **Parcial**, **Planificado / no localizado**.

## Contrato de refs (SEC-REF-01)

Abyssan acepta nombres de rama/tag, SHA, `HEAD`, `origin/main` y refs completas (`refs/heads/…`). **No** acepta `HEAD~1`, `HEAD^`, `main^{}`, `HEAD@{1}` ni globs. Esas expresiones se rechazan en `validarRefGit` (400). Fetch/pull/push revalidan URLs de remotos persistidos (`RemotePolicy`).

Ver [Recuperacion-operaciones.md](./Recuperacion-operaciones.md) y [Motor-operaciones-git.md](./Motor-operaciones-git.md).

## Consulta de estado

Solo lectura. `GET /api/git/status`. Disponible.

## Historial (grafo)

Solo lectura. `GET /api/git/commits` (límite por defecto 800, máximo 1000). `merge-base`, comparación de ramas y HEAD real disponibles; highlight completo de camino en modo aprendizaje: **parcial** (Fase 4.4).

## Diff

Solo lectura. `GET /api/git/diff`. El visor colorea hunks. **No** hay endpoint de stage por hunk o línea.

## Stage y unstage

Modifica el índice, no el working tree ni refs. Por **archivo** o `all`. Disponible. Stage por hunk/línea: **no localizado**.

## Commit

Crea commit; mueve HEAD. Undo vía journal (`reset --soft`). Disponible.

## Checkout

Cambia HEAD y, según Git, WT/índice. Undo si había rama previa. Disponible.

## Ramas

| Operación | Refs | Confirmación UI | Estado |
|-----------|------|-----------------|--------|
| Listar / comparar | No | No | Disponible |
| Crear / renombrar | Sí | No | Disponible |
| Borrar local | Sí | Escribir el nombre. Adapter rechaza borrar HEAD | Disponible |

## Etiquetas

Listar y crear. No hay ruta de borrado de tag. Disponible (CRUD incompleto).

## Stash

save, pop, drop, listado. Disponible (gestión básica).

## Merge

Modifica WT/índice/refs si Git aplica. Journal: no deshacible (usar abort). Abort/continue disponibles. Preview `operacion=merge` simula en un clon temporal y **no muta** el repo; la UI muestra explicación, cambios y riesgos antes de Ejecutar.

## Cherry-pick y revert

Nuevo commit. Journal no deshacible. Preview no mutante en `ModalConfirmacion` desde el menú contextual.

## Reset

| Tipo | WT | Índice | HEAD | Confirmación UI |
|------|----|--------|------|-----------------|
| soft | No | No | Sí | Preview + `ModalConfirmacion` |
| mixed | No | Sí | Sí | Preview + `ModalConfirmacion` |
| hard | Sí | Sí | Sí | Preview; sucio: escribir `RESET`. Undo: ref `refs/abyssan/recovery/<id>` + snapshot de sucios |

Antes del reset se crea la ref; deshacer hace reset a esa ref. El hash del journal solo comprueba que la ref siga en el mismo commit. Soft recupera HEAD con `--soft`. Mixed recupera HEAD y deja el índice como quedó tras el mixed. Si la ref no existe, no hay undo. Detalle: [Recuperacion-operaciones.md](./Recuperacion-operaciones.md).

## Fetch / pull / push

- Fetch: refs remotas; `prune` default true.
- Pull: `modo` `merge` o `rebase`. No es rebase interactivo. Journal no deshacible.
- Push: sin `--force-with-lease` en el adapter. Marca undo bloqueado.
- En Docker, HTTPS a GitHub no usa las credenciales de Windows. Paso a paso del PAT: [El push pide credenciales](./Solucion-de-problemas.md#el-push-pide-credenciales).

## Remotos

Listar, add, remove. Disponible.

## Conflictos

GET conflicto 3-way; POST resolve escribe y hace stage. Disponible.

## Clone e init

Destino ⊆ `PROJECTS_ROOT` (máx. dos niveles). Clone HTTPS/SSH. Journal no deshacible.

## Discard

WT. Confirmación UI. Snapshot para undo.

## Amend

Solo mismo `user.email`. Remoto: `confirmarRemoto` o 409. Journal no deshacible.

## Identidad git, journal, forjas

Identidad: `user.name` / `user.email` (local, global o `GIT_AUTHOR_*`). En Docker, Compose monta `ABYSSAN_GITCONFIG_HOST` y el arranque copia solo nombre y correo; no incluye el gitconfig entero del host. Journal persistente y deshacer de la punta. Forjas: OAuth y PR/MR; 503 si caen, Git local intacto.

## No localizado (README o plan)

Blame; stage hunk/línea; rebase visual interactivo; preview rebase/force-push; worktrees.

## Siguiente

- [Referencia de API](./Referencia-de-API.md)
- [Seguridad técnica](./Seguridad.md)
- [Registro de riesgos](./Registro-de-riesgos.md)
- [Home](./Home.md)
