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

### Step 3 — migración visual/comportamiento de grilla (hecho)
Archivos: `MovimientosDelMesGrillaMRT.tsx`, `MovimientosDelMesGrillaMRT.styles.ts` (+ ajustes en `page.tsx`).
- Adoptados `mrtTableProps` / `mrtTableStyleProps` / `MRT_SURFACE_PAGE` de `@/components/ui/table/mrtTable`; overrides en `styles.ts` para `tableLayout: 'fixed'` (sin scroll horizontal), anchos de columnas, `.paytype`, `.subtotal`, bulk y panel inline.
- `maxWidth: 1500` en el root de `page.tsx`; cadena flex (`flex: 1; minHeight: 0`) y `overflowX: 'hidden' / overflowY: 'auto'` en el contenedor de tabla (solo scroll vertical, header sticky).
- Toolbar estilo mockup: `Agregar`, `Agregar grupo`; bloque bulk al seleccionar (`N seleccionados · $ suma`, Exportar seleccionados, Eliminar); expand/collapse días; filtro único “Filtrar en el mes…” (concepto/categoría/monto/comentario); toggle `Crédito` (preserva el default de excluir crédito de Fase 2 y permite incluirlos); summary `N movimientos · N días`. Quitados `Refrescar` (ya en `PageHeader`) y `Exportar` siempre visible.
- Columnas: select, expand/caret, Tipo de pago (pill icono+label), Categoría, Concepto (primario + comentario secundario), Monto (mono derecha + subtotal), Acciones hover (Editar / Eliminar). Sin `Duplicar` (ver Step 4).
- Grouping por día: fila `.mrt-group-row` con colspan para `▾ Día · nombreDía · N movimientos`, subtotal en Monto y checkbox de grupo que selecciona todo el día.
- Panel inline add/edit alineado al mockup (labels y estructura ya existentes en `FilaMovimientoPanel`, estilos adaptados).

## Pendiente (plan restante)

### Step 4 — Duplicar + limpieza MRT/Fase 3
- Definir e implementar **Duplicar** (hoy no hay botón en la columna Acciones): clonar en fila inline nueva vs. persistir copia.
- Confirmar Agregar grupo + Eliminar tras el refactor toolbar.
- Eliminar legacy no usado (verificar con `rg` antes): `MovimientosDelMesGrilla.tsx` + `.styles.ts`, `components/Movimientos/GrillaToolbar/*`, `components/Movimientos/GastosProgressBar/*`, `components/Movimientos/StatsCluster/*` y exports en índices.
- Mantener `@mui/x-data-grid` mientras siga usado por Presupuesto/Vencimientos.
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
- Smoke test en Chrome headless (CDP, 1600×900) tras Step 3: 164 movimientos · 23 días, filas de grupo con colspan=4 y subtotal, `scrollWidth === clientWidth` (sin scroll horizontal) y `scrollHeight > clientHeight` (solo scroll vertical), summary/filtro/toggle Crédito/selección de día/expand-collapse/Agregar verificados.

## Siguiente paso recomendado
Retomar por **Step 3**: migrar `MovimientosDelMesGrillaMRT.tsx` al estilo/toolbar/columnas del mockup, empezando por integrar `mrtTableProps` y simplificar toolbar (evitar duplicación con header de página).
