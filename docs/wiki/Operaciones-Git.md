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

## Interfaz, paneles adaptables y atajos de teclado

### Navegación y barra superior

- La barra superior mantiene a la vista el selector de repositorio y rama actual, los contadores de sincronización con el remoto y las acciones directas **Fetch**, **Pull** (`merge` o `rebase`) y **Push**.
- El resto de herramientas (Comparar ramas, PRs/MRs, Stash, Remotos, Clonar/inicializar, Timeline, Deshacer, Consola Git, Recargar, Identidad Git y Modo aprendizaje) vive en el menú **Más acciones**, navegable por teclado (`↑`/`↓`, `Home`/`End`, `Enter`, `Esc`).
- La barra de secciones permite alternar entre **Historia** (grafo de commits), **Cambios** (staging + diff) y **PRs / MRs** sin acumular todo a la vez en pantallas estrechas.

### Comportamiento de paneles

- **Desde 1280 px de ancho (`>= 1280 px`):** el panel izquierdo (**Ramas & Tags**) y el panel derecho (**Staging**) se muestran en línea junto al grafo y pueden plegarse o desplegarse desde la barra de secciones o la cabecera de cada panel. El estado plegado se guarda en `localStorage` (`abyssan.paneles.v1`).
- **Por debajo de 1280 px (`< 1280 px`):** ambos paneles pasan automáticamente a cajones superpuestos (*drawers*) para dejar el ancho completo al grafo. Se abren con los botones **Ramas** y **Staging** y se cierran con `Esc`, haciendo clic fuera del cajón o desde su botón de cierre.
- **Tabla del grafo:** la columna **Mensaje de Commit** tiene prioridad de ancho; **Autor** y **Hash** se muestran según el ancho disponible del contenedor del grafo (`@container`) y permanecen accesibles en el tooltip de la fila y en la ficha/inspector del commit. Las fechas usan formato relativo corto en una línea (`hace 2 h`) con la fecha completa en `title`. Los chips de ramas se limitan con un indicador `+N` cuya lista completa aparece al pasar el mouse, y los nombres largos muestran elipsis con el nombre completo en el tooltip.

### Atajos de teclado

| Atajo | Acción |
|-------|--------|
| `Ctrl+K` / `Cmd+K` | Abrir o cerrar la paleta de comandos (búsqueda sobre todas las acciones). Alias: `Ctrl+Shift+P` / `Cmd+Shift+P`. |
| `Ctrl+Shift+A` / `Cmd+Shift+A` | Preparar todos los cambios pendientes (`stage all`). |
| `Ctrl+Enter` / `Cmd+Enter` | Confirmar commit cuando el foco está en el formulario de Staging. |
| `↑` / `↓` | Mover la selección entre commits cuando el foco está en el grafo, o navegar ítems en menús y paleta. |
| `Esc` | Cerrar la paleta de comandos, menús desplegables, modales o cajones laterales abiertos. |

## No localizado (README o plan)

Blame; stage hunk/línea; rebase visual interactivo; preview rebase/force-push; worktrees.

## Siguiente

- [Referencia de API](./Referencia-de-API.md)
- [Seguridad técnica](./Seguridad.md)
- [Registro de riesgos](./Registro-de-riesgos.md)
- [Home](./Home.md)
