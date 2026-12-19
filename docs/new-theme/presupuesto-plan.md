# Plan: aplicar nuevo tema a Presupuesto del mes

Fuente visual: `docs/mockups/finanzas-presupuesto.html` (mockup) + tokens/estilos base en `docs/mockups/assets/app.css` y `src/components/ThemeRegistry/theme-tokens.css`.
Referencia de grilla en app: `src/components/Movimientos/MovimientosDelMesGrilla/MovimientosDelMesGrillaMRT.tsx` y helpers `src/components/ui/table/mrtTable.ts`.

## Objetivo
Llevar `finanzas/presupuestoDelMes` al estilo del mockup, manteniendo la lógica actual de carga/edición/persistencia, y migrando la grilla de MUI DataGrid a **Material React Table (MRT)** (ya usado en el proyecto, `material-react-table@^3`).

## 1) Estructura de página (`src/app/finanzas/presupuestoDelMes/page.tsx`) — **hecho (parcial/iterado)**
- Layout alineado al mockup: topbar breadcrumb + acciones (Descartar/Exportar/Guardar con badge), strip de meses con selector, bloque de resumen por mes, toolbar (filtros/popover, búsqueda, suma parcial), tabla MRT, footer con conteo/suma.
- Estado vacío/CTA cuando no hay meses seleccionados: removido a pedido (sin meses seleccionados no se muestra panel). Los datos se cargan al elegir meses (no se precargan los 12 al montar).
- Estado elevado en página (pendientes, meses, datos, selección, filtros, acciones de grilla). Grilla controlada vía callbacks (`onDirtyChange`, `onRegisterActions`, `onRowsChange`, `onSelectionChange`).
- Toast de éxito al guardar implementado; notificaciones de error vía `Notificacion`.
- Nota: quedan detalles de ajuste fino (estilos/orden exacto vs mockup, validaciones de UX) para pulido posterior.

## 2) Selector de periodo (`src/components/comun/SeleccionadorPeriodo/*`)
- Mantener modo **exclusivo** sin cambios (lo usan otras pantallas).
- Adaptar modo **multi** al mockup:
  - Año (dropdown) + navegación año anterior/siguiente.
  - Tabs de meses consecutivos con estados `is-active` / `is-current`.
  - Extremo derecho: switch `Incluir inactivos` (o prop para renderizarlo dentro de la tira) + hint “Elegí meses consecutivos”.
- Conservar el contrato actual (`onAnioConMesesElegidos(mesesElegidos, aniosYMesesAMostrar)`) para no romper consumidores; agregar sólo lo necesario (ej. indicador de mes actual) de forma compatible.
- **Ajuste aplicado**: en modo multi, la selección emitida se reordena según el orden visible del selector (`mesesAMostrar`) para que meses/columnas respeten siempre la posición del período (no el orden de click).

## 3) Estadísticas por mes seleccionado (nuevo bloque)
- **Dropdown “Resumen de”** (alineado al margen izquierdo de la stats bar, `var(--gutter)`; sin leyenda a la derecha), poblado con los meses seleccionados en formato `Mes AAAA` (valor estable `anio-mes`).
- Inicialización: primer mes seleccionado. Si el mes del resumen deja de estar seleccionado, se limpia la selección y las stats quedan vacías/estado neutral (sin datos).
- Las stats se calculan **solo para el mes elegido en el dropdown**; la grilla sigue mostrando todos los meses seleccionados.
- Cards (derivadas de `gastosEstimados` + mes elegido):
  - Presupuesto del mes (total estimado, cantidad de subcategorías activas).
  - Real acumulado (total real, “al DD de {mes}” cuando aplique).
  - Desvío ($ y % , señal arriba/abajo).
  - Sobre presupuesto (cantidad; “por poco / por mucho”) + tooltip hover/focus con detalle por subcategoría (real - estimado).
  - Medidor: % presupuesto usado vs % del mes transcurrido (tick esperado), con estado visual (warn/danger) según umbral.
- Reglas de estado (consistentes con mockup): dentro / cerca del límite ≥ 85% / pasado ≤ 15% / muy pasado (definir umbrales exactos en código según mockup, documentar en componente).

## 4) Toolbar y filtros
- Botón `Filtros` con popover:
  - **Mostrar** (radio): Estimado y real / Solo estimado / Solo real.
  - **Estado vs. presupuesto** (checkbox): dentro, cerca, pasado, muy pasado.
  - Badge con cantidad de filtros activos + `Restablecer`.
- Input “Filtrar categoría o subcategoría…”.
- Leyenda de pills de estado (derecha) + `Suma parcial` de filas seleccionadas (respecto al mes de referencia/selección visible; definir: suma de estimado del mes actual/seleccionado en grilla).
- Exportar respeta filtro/selección (mantener comportamiento actual: seleccionadas o todas las visibles).

## 5) Grilla: migración a Material React Table
Reemplazar `GastosEstimadosDelMesGrilla` (DataGrid) por una implementación MRT (ej. `GastosEstimadosDelMesGrillaMRT`), reutilizando `mrtTableProps` / `MRT_NUMERIC_CELL_SX` / `MRT_GROUP_ROW_SX` de `src/components/ui/table/mrtTable.ts`.

### Columnas
- Selección (checkbox) + expand/collapse de categoría (chevron) en la fila de categoría.
- `Categoría / Subcategoría` (indentado para subcategorías; badge con cantidad en categoría; badge `Inactiva` cuando corresponda).
- Una columna por mes elegido (`Mayo`, …) + columna `Promedio`.
- Marcar columna del mes actual (`is-current`) y la del mes de stats solo si se decide (mínimo: mes actual como en mockup).
- **Ajustes aplicados**: el orden de columnas de meses se deriva del orden del selector (`aniosYMesesAMostrar`) y se fuerza con `state.columnOrder` en MRT (MRT no respeta por sí solo el orden del array al aparecer columnas). `Promedio` promedia sobre los 12 meses recuperados/visibles en el selector (`allMonths`), no solo sobre los meses elegidos.

### Filas / agrupación
- Fila **categoría** (agrupadora): totales estimado/real por mes; colapsable (estado local `colapsado` como hoy, o `expanded` de MRT con `getSubRows`); estilo `row-category`/`mrt-group-row`.
- Fila **subcategoría**: celda por mes con **dos líneas** (estimado arriba, real abajo con color/dot por estado vs presupuesto) usando `Cell` custom; formato moneda `es-AR` como hoy.
- Fila **inactiva**: atenuada + `—` cuando no hay estimado (mantener lógica actual de `incluirInactivos`).
- **Footer** (`TableFooter`/MRT footer): totales por mes + promedio.

### Edición y estado sucio
- Editable solo el **estimado** de subcategorías (no categorías calculadas), activado por doble clic (o `enableEditing` por celda/columna en MRT).
- Editor numérico inline (reusar/adaptar `editores/GastoEstimadoDelMes.tsx` a MRT `Edit`/`muiEditTextFieldProps` o cell custom).
- Marcar celdas modificadas (`is-dirty`) y propagar recálculo de totales de categoría por mes (reusar lógica actual `actualizarGastosEstimadosDeCategoria` / `actualizarGastosCategorias`).
- Mantener tracking de cambios sin guardar (`unsavedRows`/`rowsBeforeChange`) y API de `saveChanges`/`discardChanges`/`hasUnsavedRows`.

### Persistencia / datos
- Sin cambios de backend: seguir usando `obtenerGastosEstimadosPorAnio` y `persistirGastoEstimado`.
- Mantener colapso inicial de categorías configuradas (`Viajes - Total mensual`, `Other - Total mensual`) y `incluirInactivos`.
- Calcular `Promedio` por fila (estimado/real según vista) en frontend.

## 6) Estilos
- Reusar tokens existentes (`--bg-*`, `--text-*`, `--accent*`, `--danger/success/attention/done`, `--font-mono`, `--gutter`, radios) y helpers MRT.
- Estilos específicos del presupuesto (scoped al componente/página o módulo CSS): month strip, stat cards/tooltip, meter, pills de estado, celda dos líneas, marcador `is-current`, celda dirty, popover filtros, toast.
- Evitar dependencias nuevas en UI; no agregar DataGrid-specific styling nuevo (se migra a MRT). Única excepción posterior: Vitest/Vite para tests de helpers puros.

## 2–6) Estado
- **2) Periodo**: se mantiene `SeleccionadorPeriodo`; se agregó toggle “Incluir inactivos” en el layout de página (y recarga de datos). OK. Selección multi reordenada por posición del selector.
- **3) Stats por mes**: dropdown “Resumen de”, cards y tooltip “Sobre presupuesto” implementados con cálculos en página. OK (con algunos casts/ajustes TS necesarios).
- **4) Toolbar/filtros**: popover filtros (vista + estados) + búsqueda + badge + suma parcial. OK.
- **5) Grilla MRT**: `src/components/presupuesto/GastosEstimadosDelMesGrillaMRT.tsx` creada; columnas por meses elegidos + promedio; edición inline de estimado (dblclick) marca dirty; persistencia vía `persistirGastoEstimado`; selección conectada al page. OK (base funcional). Orden de columnas fijado con `columnOrder`; `Promedio` sobre los 12 meses del rango cargado.
- **6) Estilos**: usa tokens/variables existentes y estilos inline/sx; pendiente pulido fino vs mockup.

## 7) Verificación
- `npx tsc --noEmit`: OK tras los últimos cambios.
- `npm test` (Vitest): 5 archivos / 20 tests OK (`statusOf`: marginal, umbrales, sin datos, levemente-pasado, pasado 5–15 %).
- `npm run build`: antes fallaba por tipos en `page.tsx` (acceso a `statsMonth.mes`/comparaciones); se aplicaron ajustes (casts + guards). Queda re-ejecutar `npm run build` tras este último bloque de cambios.
- `npm run lint`: reporta errores preexistentes de React hooks (incl. `react-hooks/refs` en la grilla y `set-state-in-effect` en otros componentes); no introducidos por los tests ni por `statusOf`.

## 8) Ajustes posteriores al plan original
- **Formato**: sin decimales y con redondeo (`transformNumberToCurrenty(..., 0)`) en `page.tsx` y en la grilla (estimado, real, promedios, totales, suma parcial/total y tooltips).
- **Estado vs. presupuesto** (`src/lib/presupuesto/gastosEstimadosDelMes.ts`, re-exportado por la grilla):
  - `marginal`: estimado **y** real `< $20.000` (gris, `var(--text-tertiary)`; si ambos son 0 => `null`).
  - `levemente-pasado`: real > estimado pero incremento `< 5 %` (naranja, `var(--attention)`).
  - `pasado`: incremento `>= 5 %` y `<= 15 %` (rojo, `var(--danger)`).
  - `muy-pasado`: incremento `> 15 %` (`var(--done)`).
  - `cerca`: real entre el 85 % y el 100 % del estimado; ahora celeste (`var(--accent)`).
  - `dentro`: real `< 85 %` del estimado (`var(--success)`).
- **Filtros**: orden de arriba abajo = `marginal, dentro, cerca del límite, levemente pasado, pasado, muy pasado`; popover con `zIndex: 1500` y cierre al hacer click fuera.
- **Tests**: Vitest `^5.1.2` + Vite `^8` (instalados con `--legacy-peer-deps --ignore-scripts` por conflictos de dependencias del repo); script `npm test`. `statusOf` salió del componente a `src/lib/presupuesto/gastosEstimadosDelMes.ts` y sus tests viven en `src/lib/presupuesto/tests/`.
- **Stats/tooltip**: “Sobre presupuesto” incluye marginal/levemente/pasado/muy-pasado y detalla el desvío con el color del estado.

## Fuera de alcance / notas
- Sin cambios de ORM/endpoints. MRT ya estaba; se agregaron solo Vitest/Vite para tests de helpers puros.
- Accesibilidad básica pendiente de revisión (popover/tooltip).

## Estado actual (resumen)
- Página `finanzas/presupuestoDelMes` migrada al nuevo layout; grilla migrada a MRT en `components/presupuesto/GastosEstimadosDelMesGrillaMRT.tsx`.
- Aclaración de datos: el fetch se hace por rango de 12 meses (los del selector) al elegir meses; la grilla siempre trabaja sobre esos 12 (columnas visibles = meses elegidos; `Promedio` = promedio de los 12 meses cargados).
- `statusOf` y `EstadoPresupuesto` viven en `src/lib/presupuesto/gastosEstimadosDelMes.ts` con tests unitarios (Vitest); la grilla re-exporta el tipo para compatibilidad.
- Tipos TS: `npx tsc --noEmit` OK; tests: 20/20 OK.
- Pendiente: `npm run build` final, revisión de errores de lint preexistentes y pulido visual vs `docs/mockups/finanzas-presupuesto.html`.
