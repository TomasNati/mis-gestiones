# Movimientos (`/finanzas/movimientosDelMes`) — plan de migración y estado

> Estado guardado tras reinicio del server. No repetir trabajo completado.

## Fuente visual
- Mockup: `docs/mockups/finanzas-movimientos.html`
- Estilos/tokens compartidos: `docs/mockups/assets/app.css`
- Plan global relacionado: `docs/new-theme/plan-rediseno-tema.md` (Fase 3 — Movimientos)
- Refactor MRT previo: `docs/new-theme/movimientos-refactor-mrt.md` (Fase 1/2 completas; Fase 3 pendiente)

## Implementación actual (base)
- Página: `src/app/finanzas/movimientosDelMes/page.tsx`
- Grilla: `src/components/Movimientos/MovimientosDelMesGrilla/MovimientosDelMesGrillaMRT.tsx` (+ `.styles.ts`)
- Editores/panel inline existentes: `FilaMovimientoPanel.tsx`, `FilaMovimientoEdicion.tsx`, `FilaGrupoModal.tsx`
- Selectores: `src/components/comun/SeleccionadorPeriodo/SeleccionadorPeriodo.tsx`

## Completado (esta sesión)

### Step 1 — frame de página (hecho)
Archivo: `src/app/finanzas/movimientosDelMes/page.tsx`
- Reemplazado header custom por `PageHeader` (`@/components/ui`) con breadcrumb `Finanzas / Movimientos del mes`.
- Acciones en header: toggle `Gráficos`, `Refrescar`. **`Exportar CSV` eliminado** (botón + handler + imports).
- Gráficos ocultos por defecto (`mostrandoGraficos = false`).
- `SeleccionadorPeriodo` se mantiene (modo exclusivo).
- Charts movidos arriba de stats; panel de charts en grid responsive (3 columnas en desktop).
- Reemplazado `StatsCluster` deprecated de Movimientos + `GastosProgressBar` por `StatsCluster` genérico (`@/components/ui`).
- Stats calculadas: Presupuesto, Gastado (accent), Pendiente (`para N días restantes`), Promedio diario (`objetivo ...`) + meter ancho `% usado vs % mes transcurrido` (`tone: 'accent'` azul). `diffPts = pctUsado - pctMes` (puntos porcentuales de ritmo).
- Limpieza: removidos imports/usos de `Movimientos/StatsCluster`, `GastosProgressBar`, `Link` viejo, y TODO de rediseño en la página.

### Step 2 — charts retheme (hecho)
Archivos nuevos:
- `src/components/graficos/GastoAcumuladoChart.tsx`
- `src/components/graficos/GastosPorCategoria.tsx`
- `src/components/graficos/TipoDePagoChart.tsx`

Detalles:
- **Gasto acumulado**: SVG custom (sin MUI charts), usa vars del tema (`--accent`, `--series-muted`, `--border-*`). Línea acumulada + área + barras de gasto diario + línea punteada de presupuesto ideal + marca “hoy”. Tooltip nativo en punto final y barras diarias; etiqueta visible con acumulado al día actual.
- **Por categoría**: componente custom (barras horizontales estilo mockup), top 5 + `Otras (n)`. Barra “Otras” en `--series-muted`, resto `--accent`. Muestra monto + %. Tooltip **solo sobre la barra** (no sobre nombre/monto) con detalle de subcategorías ordenado por gasto desc.
- **Tooltip “Otras”**: agrupado por categoría; categorías ordenadas por gasto desc; subcategorías dentro de cada categoría ordenadas por gasto desc; separador horizontal (`Divider`) entre categorías. Se abre por click (no hover), no se cierra por mouse-out, se cierra al click fuera; `maxHeight: 320` + `overflowY: auto`.
- **Tipo de pago**: componente custom estilo mockup (barras horizontales Débito/Crédito/Efectivo con icono + monto + %), no pie/stack.

## Pendiente (plan restante)

### Step 3 — migración visual/comportamiento de grilla (MRT)
Archivo principal: `src/components/Movimientos/MovimientosDelMesGrilla/MovimientosDelMesGrillaMRT.tsx` (+ estilos).
- Adoptar estilos compartidos de tabla: `mrtTableProps`/`MRT_*` de `@/components/ui/table/mrtTable` (mantener overrides funcionales: grouping, sin paginación, expand/detail panel).
- Toolbar estilo mockup: `Agregar`, `Agregar grupo`; bloque bulk al seleccionar (`N seleccionados · suma`, Exportar, Eliminar); expand/collapse días; filtro único “Filtrar en el mes…” (concepto/monto/comentario); summary `N movimientos · N días`.
- Reconciliar con toolbar/built-ins de MRT (evitar doble toolbar/botones duplicados con header de página; hoy Refrescar/Exportar quedaron duplicados conceptualmente porque la grilla aún tiene su Exportar).
- Columnas mockup: select, Tipo de pago (icono+label), Categoría, Concepto (primario + comentario secundario), Monto (mono, derecha), Acciones (hover: editar / duplicar / eliminar).
- Acción **Duplicar**: no existe hoy; definir comportamiento (clonar en fila inline nueva / persistir copia) e implementar.
- Mantener grouping por día/subtotal y checkbox de grupo; ajustar render de fila grupo/meta al mockup.
- Alinear panel inline add/edit a mockup (labels/estructura visual).

### Step 4 — limpieza MRT/Fase 3
- Confirmar Agregar grupo + Eliminar siguen OK tras refactor toolbar.
- Eliminar legacy no usado (verificar con `rg` antes): `MovimientosDelMesGrilla.tsx` + `.styles.ts`, `components/Movimientos/GrillaToolbar/*`, `components/Movimientos/GastosProgressBar/*`, `components/Movimientos/StatsCluster/*` y exports en índices.
- Mantener `@mui/x-data-grid` mientras siga usado por Presupuesto/Vencimientos.

### Step 5 — ajustes de soporte
- `SeleccionadorPeriodo`: counts por mes (badge `96`) solo si se decide implementarlo (requiere prop/data).
- Export: si se reexpone, reutilizar handler único (hoy la página ya no exporta; la grilla MRT sí).

## Decisiones / notas abiertas
- **Duplicar movimiento**: pendiente definición.
- **Counts por mes en tabs**: pendiente (no soportado por `SeleccionadorPeriodo`).
- **Charts**: se optó por componentes custom/SVG para matchear mockup y tokens; se mantienen archivos viejos (`TipoDeGastoPorMes.tsx`, `CrecimientoDeGastosEnElMes.tsx`) por si hay otras referencias (hoy la página ya no los usa).
- **Meter**: azul (`accent`) por pedido; `+N pts` = `% presupuesto usado - % mes transcurrido` (ritmo lineal).

## Verificación realizada
- `npx eslint` OK en archivos tocados (página + 3 charts nuevos).
- `npx tsc --noEmit` falla solo por errores preexistentes/no relacionados:
  - `src/lib/presupuesto/tests/statusOf.levementePasado.test.ts` (Cannot find module 'vitest')
  - `src/lib/presupuesto/tests/statusOf.marginal.test.ts`
  - `src/lib/presupuesto/tests/statusOf.pasado.test.ts`
  - `src/lib/presupuesto/tests/statusOf.sinDatos.test.ts`
  - `src/lib/presupuesto/tests/statusOf.umbrales.test.ts`
- Sin smoke test visual en browser en esta sesión.

## Siguiente paso recomendado
Retomar por **Step 3**: migrar `MovimientosDelMesGrillaMRT.tsx` al estilo/toolbar/columnas del mockup, empezando por integrar `mrtTableProps` y simplificar toolbar (evitar duplicación con header de página).
