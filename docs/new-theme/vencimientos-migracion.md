# Plan: migración de Finanzas / Vencimientos al nuevo tema

**Mockup (fuente de verdad):** `docs/mockups/finanzas-vencimientos.html` (`assets/app.css`, `assets/shell.js`).
**Página:** `/finanzas/vencimientos` (`src/app/finanzas/vencimientos/page.tsx`).
**Estado actual:** **implementado** (UI migrada a MRT + componentes del nuevo tema; sin cambios de modelo/DB ni de flujos de negocio). Queda pendiente únicamente la revisión visual/manual en navegador contra el mockup y la limpieza de errores preexistentes ajenos al alcance (ver §7).

## 0. Cambio de mockup ya aplicado

- Modal **Copiar vencimientos** (`#copiarModal`): la selección muestra **solo mes/año** (`10/2026`) y el label pasó a `Mes de destino`. El texto aclara que no se elige día: se conserva el día de cada vencimiento.
- Motivo: la lógica real de copiado ignora el día (`copiarVencimientos` en `src/lib/orm/actions.ts` usa año/mes de `fechaDeCopiado` y conserva `getUTCDate()` del vencimiento original).

## 1. Alcance e implementación

Migrar la página para que coincida con el mockup y con las reglas del sistema (`docs/mockups/index.html` / Fase 5 de `plan-rediseno-tema.md`), sin cambiar comportamiento de negocio salvo los ajustes de UI pedidos durante la implementación.

**Completado:**
- Reemplazo total de `@mui/x-data-grid` por MRT (`mrtTableProps`) y componentes del nuevo tema (`PageHeader`, `StatsCluster`, `Pill`, `ConfirmDeleteModal`).
- Eliminación de `VencimientoGrilla/Toolbar/` y `CopiarModal/CopiarModal.styles.ts`.
- Eliminación del `LocalizationProvider` duplicado en la página (ya provisto por `ClientProviders`).
- Reemplazo de `window.confirm` por `ConfirmDeleteModal` para borrado individual y masivo.
- Ajustes de UI solicitados tras la primera pasada:
  1. Tristates `Anual`/`Pagado` muestran solo `cualquiera` / `Sí` / `No` (se quitó “· solo pendientes”).
  2. Sin barra de selección de MRT (“N of M row(s) selected / Clear selection”): `positionToolbarAlertBanner: 'none'`.
  3. `Copiar del mes anterior` y `Agregar vencimiento` **fuera del `PageHeader`**; viven en la tabla (toolbar / estado vacío).
  4. `+ Agregar vencimiento` va justo después de `X vencimientos |`; `Suma parcial` al final a la derecha.
  5. Sin botón de lupa / search de MRT: `enableGlobalFilter: false` (la búsqueda es la tira de filtros).
  6. Sin botón “Ver movimiento” en la celda `Pago` (se conservan fecha y monto real si difiere).
  7. Columna `acciones` **pineada a la derecha** (`enableColumnPinning` + `columnPinning: { right: ['acciones'] }`) para que editar/copiar/eliminar queden en el borde del viewport al hacer hover, sin scrollear.
  8. Columna `Vencimiento` con ancho fijo `maxSize: 500` (`size: 500`, `minSize: 220`, `grow: false`) y texto con wrap (`whiteSpace: 'normal'`, `overflowWrap: 'anywhere'`).

**Fuera de alcance:** cambios de modelo/DB, importación, rediseño de otras páginas, “Marcar pagados” masivo (no existe server action).

## 2. Estructura implementada (frame)

1. **`PageHeader`** (`@/components/ui`)
   - Breadcrumb: `Finanzas / Vencimientos`.
   - Sin acciones en la cabecera (todas se movieron al toolbar/estado vacío de la tabla).
2. **Filtros / tira de control** (`Filtros.tsx` + `Filtros.styles.ts`, estilo mockup `.filters`)
   - `Desde` / `Hasta` con `DatePicker` día/mes/año, formato `DD/MM/YYYY`.
   - Navegación de mes anterior/siguiente.
   - `Tipo` multiselect (chips removibles).
   - Tristates `Anual` y `Pagado` (`cualquiera` / `Sí` / `No`), conservando `BuscarVencimientosPayload`.
   - Acciones `Limpiar` y `Buscar`.
3. **`StatsCluster`** (`@/components/ui`; `StatItem.label` pasó a opcional para el stat ancho solo con barra)
   - Total del período, Pagado, Pendiente, Vencidos y barra de progreso `% pagado del período` (`.stat--wide`).
   - Calculados sobre `vencimientos` cargados; montos en font mono.
4. **Toolbar de tabla** (`renderTopToolbarCustomActions`, sin banner de selección ni search global)
   - Si hay selección: `N seleccionados · $suma` + `Copiar` + `Eliminar`.
   - Siempre: `X vencimientos | + Agregar vencimiento` … `Suma parcial $suma` (alineada a la derecha).
   - Copiar/eliminar masivos operan sobre las filas seleccionadas.
5. **Tabla MRT** (`VencimientoGrilla.tsx`).
6. **Footer de tabla** (`renderBottomToolbarCustomActions` + `muiPaginationProps`)
   - Conteo `X pagados · Y pendientes · Z vencidos` y paginación (50/100/200).
7. **Estados auxiliares**
   - Vacío (`renderEmptyRowsFallback`): “No hay vencimientos entre…” + CTA `Copiar del mes anterior`.
   - Éxito/error: `Notificacion` existente (sin duplicar mecanismos).

## 2.1. Diagrama de componentes y zonas de pantalla

```text
┌─ Página /finanzas/vencimientos (page.tsx) ─────────────────────────────────────────────┐
│  Orquesta estado, carga, filtros, selección y acciones                                 │
│                                                                                        │
│  ┌─ PageHeader (@/components/ui) ──────────────────────────────────────────────────┐  │
│  │ Breadcrumb: Finanzas / Vencimientos   (sin acciones)                             │  │
│  └──────────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                        │
│  ┌─ Filtros.tsx ────────────────────────────────────────────────────────────────────┐  │
│  │ Desde [DD/MM/YYYY]  Hasta [DD/MM/YYYY]  [◀ Mes ▶]                               │  │
│  │ Tipo [chips ▾]  Anual (cualquiera/Sí/No)  Pagado (cualquiera/Sí/No) [Limpiar][Buscar] │
│  └──────────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                        │
│  ┌─ StatsCluster (@/components/ui) ────────────────────────────────────────────────┐  │
│  │ [Total período] [Pagado] [Pendiente] [Vencidos] [barra % pagado — wide]        │  │
│  └──────────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                        │
│  ┌─ VencimientoGrilla.tsx (MRT) ───────────────────────────────────────────────────┐  │
│  │ ┌─ Toolbar propio (sin banner MRT, sin lupa) ──────────────────────────────────┐ │  │
│  │ │ [N sel · $suma Copiar Eliminar] | X vencimientos | + Agregar vencimiento  Suma parcial │
│  │ └──────────────────────────────────────────────────────────────────────────────┘ │  │
│  │ ┌─ Cabecera + filas MRT (acciones pinned right) ───────────────────────────────┐ │  │
│  │ │ [ ] Estado | Vencimiento (≤500px, wrap) | Fecha | Monto | Anual | Pago | Comprob. | Acc.│
│  │ │ [ ] Pill    Cat·Subcat   DD/MM   $ mono  Pill/—  fecha   📎 N     ✎ ⧉ 🗑  │ │  │
│  │ │             detalle      s/confirmar          $ real     └─ abre popover     │ │  │
│  │ │ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  separador "Hoy" (si aplica)  ─ ─ ─ ─ ─ ─ ─ ─ ─ │ │  │
│  │ └──────────────────────────────────────────────────────────────────────────────┘ │  │
│  │ ┌─ Footer ─────────────────────────────────────────────────────────────────────┐ │  │
│  │ │ X pagados · Y pendientes · Z vencidos                    Paginación < 1 2 > │ │  │
│  │ └──────────────────────────────────────────────────────────────────────────────┘ │  │
│  │ Estado vacío: "No hay vencimientos entre..." + CTA [Copiar del mes anterior]     │  │
│  └──────────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                        │
│  Notificacion (existente) → feedback éxito/error                                        │
└────────────────────────────────────────────────────────────────────────────────────────┘

Overlays / modales (montados por page.tsx; fuera del flujo de la tabla)
┌──────────────────────────────┐  ┌────────────────────────────────────────────┐
│ CopiarModal [adaptado]       │  │ AgregarEditarModal [adaptado]               │
│ - "Copiar vencimientos"      │  │ - Datos del vencimiento                     │
│ - "Se copian N vencimientos" │  │ - ComprobantesSection [adaptado] (plegable) │
│ - Mes de destino [MM/YYYY]   │  │ - CrearPagoModal [adaptado]                 │
│ - Conserva día original      │  │ [Cancelar] [Guardar]                        │
│ [Cancelar] [Copiar N]        │  │                                             │
└──────────────────────────────┘  └────────────────────────────────────────────┘
┌──────────────────────────────┐  ┌────────────────────────────────────────────┐
│ ConfirmDeleteModal           │  │ ComprobantesPopover.tsx [adaptado]          │
│ (reemplaza window.confirm)   │  │ - Anclado a celda "Comprobantes"            │
│                              │  │ - Lista, descarga, estado carga/error       │
└──────────────────────────────┘  └────────────────────────────────────────────┘
```

| Componente | Estado | Zona / responsabilidad |
|---|---|---|
| `src/app/finanzas/vencimientos/page.tsx` | **adaptado** | Compone el frame; maneja estado, carga, filtros, selección, stats y acciones. |
| `PageHeader` (`@/components/ui`) | reutilizar | Cabecera: breadcrumb `Finanzas / Vencimientos` (sin acciones). |
| `Filtros.tsx` + `Filtros.styles.ts` | **adaptado** | Tira de control: rango desde/hasta, navegación de mes, tipo, tristates anual/pagado, limpiar/buscar. |
| `StatsCluster` (`@/components/ui`) | reutilizar (+ `label` opcional) | KPIs del período filtrado + barra `% pagado`. |
| `VencimientoGrilla.tsx` | **reescrito a MRT** | Tabla principal: columnas, pinned `acciones`, selección, separador "Hoy", toolbar/footer propios, estados de carga/vacío. |
| `VencimientoGrilla/Toolbar/` | **eliminado** | Reemplazado por `renderTopToolbarCustomActions` / `renderBottomToolbarCustomActions`. |
| `ComprobantesPopover.tsx` | **adaptado** | Popover anclado a la celda de comprobantes: header (`N comprobantes · subcategoría`), lista y descarga. |
| `CopiarModal.tsx` (+ styles eliminado) | **adaptado** | Modal de copiado masivo con destino mes/año (`MM/YYYY`) y `cantidad`. |
| `AgregarEditarModal.tsx` + `.styles.ts` | **adaptado** | Modal de alta/edición (usando `MuiDialog` del tema). |
| `ComprobantesSection.tsx` | **adaptado** | Sección de comprobantes dentro del modal de alta/edición. |
| `CrearPagoModal.tsx` | **adaptado** | Modal para crear/vincular movimiento de pago. |
| `vencimientosUtils.ts` | **ampliado** | `obtenerEstadoVencimiento`, `diaUtc`, `dayjs.extend(utc)` centralizado y `obtenerMovimientosParaVencimientosUI`. |
| `ConfirmDeleteModal` | **reutilizado** | Confirmación antes de borrar (individual o masivo). |
| `Notificacion` | reutilizar | Mensajes de éxito/error existentes. |

## 3. Tabla: migración DataGrid → MRT (completada)

`VencimientoGrilla` usa `useMaterialReactTable` con `mrtTableProps({ surface: MRT_SURFACE_PAGE })` (`src/components/ui/table/mrtTable.ts`). No quedan imports de `@mui/x-data-grid` en `src/components/vencimientos`.

### Columnas implementadas
- Selección (`mrt-row-select`, deshabilitada en la fila separadora).
- **Estado**: `Pill` por `obtenerEstadoVencimiento`. Sin filas pintadas.
- **Vencimiento**: `Categoría · Subcategoría` + `comentarios`; `size/maxSize: 500`, `minSize: 220`, `grow: false`, wrap de texto.
- **Fecha**: `DD/MM/YYYY`; badge `sin confirmar` si `fechaConfirmada === false`.
- **Monto**: numérico a la derecha, mono (`MRT_NUMERIC_CELL_SX`).
- **Anual**: `Pill outline "Anual"` o `—`.
- **Pago**: fecha de pago y monto real secundario si difiere; **sin botón “Ver movimiento”**.
- **Comprobantes**: botón `paperclip + N` que abre `ComprobantesPopover`; `—` cuando no hay.
- **Acciones** (hover/focus, **pinned a la derecha**): editar, copiar al mes siguiente, eliminar.

### Comportamientos
- Orden inicial: `fecha` ascendente; densidad `compact`; paginación 50 (opciones 50/100/200).
- Fila separadora **“Hoy”** (`mrt-group-row`, `colSpan: 8` en `estado`) insertada solo cuando el rango la incluye, sin romper selección/ids.
- Selección con `rowSelectionActiva` derivada para limpiar selecciones obsoletas al cambiar datos + suma parcial de montos.
- `positionToolbarAlertBanner: 'none'` y `enableGlobalFilter: false`: sin banner de selección ni lupa de MRT.
- `enableColumnPinning: true` + `initialState.columnPinning: { right: ['acciones'] }`: los botones de fila quedan fijos al borde derecho del viewport.
- Estados de carga (`isLoading` con skeleton de MRT) y vacío (`renderEmptyRowsFallback`).

### Cálculo de estado (`src/components/vencimientos/vencimientosUtils.ts`)
`obtenerEstadoVencimiento({ pago, fecha }, now = new Date())` usa `diaUtc` (`dayjs.utc(...).startOf('day')`, plugin `utc` extendido en el mismo módulo):
- `pago` presente → `{ label: 'Pagado', variant: 'success', icon: 'check' }`.
- `diff < 0` → `{ label: 'Vencido', variant: 'danger', icon: 'alert-circle' }`.
- `diff <= 1` → `{ label: 'Vence en 1 día', variant: 'danger', icon: 'alert-circle' }` (conserva la regla urgente anterior `diff <= 1`).
- `diff <= 3` → `{ label: 'Vence en N días', variant: 'attention', icon: 'clock' }`.
- Resto → `{ label: 'Pendiente', variant: 'neutral', icon: null }`.

## 4. Archivos tocados

- `src/app/finanzas/vencimientos/page.tsx` — frame, stats, orquestación, `ConfirmDeleteModal`, sin `PageHeader.actions`, sin `LocalizationProvider` duplicado.
- `src/components/ui/StatsCluster/StatsCluster.tsx` — `StatItem.label` opcional.
- `src/components/vencimientos/Filtros/Filtros.tsx` + `Filtros.styles.ts` — tira del mockup, tristates sin texto “solo pendientes”.
- `src/components/vencimientos/VencimientoGrilla/VencimientoGrilla.tsx` — MRT completo.
- `src/components/vencimientos/VencimientoGrilla/ComprobantesPopover.tsx` — popover del mockup (`onGestionar` / `subcategoria` opcionales).
- `src/components/vencimientos/VencimientoGrilla/Toolbar/Toolbar.tsx` + `Toolbar.styles.ts` — **eliminados**.
- `src/components/vencimientos/CopiarModal/CopiarModal.tsx` — mes/año + `cantidad`; `CopiarModal.styles.ts` **eliminado**.
- `src/components/vencimientos/AgregarEditarModal/` (`AgregarEditarModal.tsx`, `.styles.ts`, `ComprobantesSection.tsx`, `CrearPagoModal.tsx`) — adaptados al `MuiDialog` y estilos del tema.
- `src/components/vencimientos/vencimientosUtils.ts` — estado + UTC centralizado + `obtenerMovimientosParaVencimientosUI`.

## 5. Datos / lógica preservada

- Carga de tipos (`obtenerSubCategorias(TipoDeGasto.Fijo)`) y vencimientos (`obtenerVencimientos`).
- Alta/edición (`persistirVencimiento`), borrado (`eliminarVencimiento`), copia (`copiarVencimientos`).
- Carga/descarga/eliminación de comprobantes y límite de upload (`MAX_COMPROBANTES`, `maxUploadBytes`).
- Búsqueda de movimientos para vincular pago / crear pago relacionado.
- Mensajes de notificación existentes (éxito/error, errores parciales de comprobantes).
- `Copiar del mes anterior`: carga los vencimientos del mes anterior y abre `CopiarModal` con destino = mes filtrado; acción por fila precarga ese vencimiento y destino = mes siguiente.

## 6. Decisiones tomadas

| Tema | Decisión |
|---|---|
| `PageHeader.actions` | Se quitaron `Copiar del mes anterior` y `Agregar vencimiento` (pedido explícito); ambas siguen disponibles en la tabla / estado vacío. |
| Copiar / Eliminar masivo | Solo sobre filas seleccionadas; sin `Marcar pagados` (no hay server action). |
| “Copiar al mes siguiente” por fila | Precarga el vencimiento y abre `CopiarModal` con mes siguiente. |
| Separador “Hoy” | Fila especial `esSeparadorHoy`, no seleccionable, con `colSpan: 8` en `estado`. |
| Pills vs. color de fila | Sin `StyledDataGrid` ni clases `row-pagado/warning/danger`; estado solo vía `Pill`. |
| Banner de selección / lupa MRT | Desactivados (`positionToolbarAlertBanner: 'none'`, `enableGlobalFilter: false`). |
| Columna `acciones` | Pineada a la derecha para permanecer visible al hacer hover sin scroll horizontal. |
| Columna `Vencimiento` | Ancho fijo máximo 500 px con wrap. |
| `DatePicker` mes/año | Contrato `onCopiar(fecha: Date)` intacto; `copiarVencimientos` solo usa año/mes. |

## 7. Verificación

**Realizada (cambios en alcance):**
- `npx eslint src/app/finanzas/vencimientos src/components/vencimientos src/components/ui/StatsCluster/StatsCluster.tsx` → limpio.
- `npx tsc --noEmit` → sin errores en archivos tocados.
- `grep -rn "@mui/x-data-grid" src/components/vencimientos src/app/finanzas/vencimientos` → sin resultados.
- Smoke test autenticado con `next dev` (puerto 9999): `GET /finanzas/vencimientos` → `200`, sin errores de compilación; HTML contiene `data-pinned="true"` y `right: 0px` en la cabecera de `acciones`, y no contiene “solo pendientes”.

**Errores preexistentes fuera de alcance (sin modificar):**
- `npm run lint` global: 3 errores `react-hooks/set-state-in-effect` en `src/components/FiltrosMovimientos.tsx:53:5`, `src/components/Movimientos/MovimientosDelMesGrilla/MovimientosDelMesGrilla.tsx:108:5` y `src/components/Notificacion/Notificacion.tsx:17:5`.
- `npx tsc --noEmit`: 5 errores `Cannot find module 'vitest'` en `src/lib/presupuesto/tests/statusOf.*.test.ts`.

**Pendiente (revisión manual en navegador):**
- Comparar visualmente contra `docs/mockups/finanzas-vencimientos.html`: frame, filtros, stats, toolbar, tabla, footer, vacío.
- Pills de estado (sin filas pintadas), badge `sin confirmar`, badge `Anual`.
- Selección + suma parcial + copiar/eliminar (y confirmación).
- Popover de comprobantes (descarga, error sin ruta, estado cargando).
- Modal copiar con selector mes/año (`MM/YYYY`) y copia conservando el día.
- Modales alta/edición/confirmación con estilos del tema y pinned de `acciones` con scroll horizontal.
