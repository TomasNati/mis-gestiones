# Plan: migración de Finanzas / Vencimientos al nuevo tema

**Mockup (fuente de verdad):** `docs/mockups/finanzas-vencimientos.html` (`assets/app.css`, `assets/shell.js`).
**Página actual:** `/finanzas/vencimientos` (`src/app/finanzas/vencimientos/page.tsx`).
**Estado actual:** UI basada en MUI/DataGrid con estilos propios antiguos; no usa el frame del nuevo tema.

## 0. Cambio de mockup ya aplicado

- Modal **Copiar vencimientos** (`#copiarModal`): la selección muestra **solo mes/año** (`10/2026`) y el label pasó a `Mes de destino`. El texto aclara que no se elige día: se conserva el día de cada vencimiento.
- Motivo: la lógica real de copiado ignora el día (`copiarVencimientos` en `src/lib/orm/actions.ts` usa año/mes de `fechaDeCopiado` y conserva `getUTCDate()` del vencimiento original).

## 1. Alcance

Migrar la página para que coincida con el mockup y con las reglas del sistema (`docs/mockups/index.html` / Fase 5 de `plan-rediseno-tema.md`), sin cambiar comportamiento de negocio salvo los ajustes de UI necesarios.

Fuera de alcance: cambios de modelo/DB, importación, rediseño de otras páginas.

## 2. Estructura objetivo (frame)

1. **`PageHeader`** (`@/components/ui`)
   - Breadcrumb: `Finanzas / Vencimientos`.
   - Acciones: `Copiar del mes anterior` (secundario) y `Agregar vencimiento` (primario).
2. **Filtros / tira de control** (estilo mockup `.filters`)
   - `Desde` / `Hasta` con `DatePicker` día/mes/año, formato `DD/MM/YYYY`.
   - Navegación de mes anterior/siguiente.
   - `Tipo` multiselect (chips removibles).
   - Tristates `Anual` y `Pagado` (cualquiera / sí / no), con el valor activo visible.
   - Acciones `Limpiar` y `Buscar`.
3. **`StatsCluster`** (`@/components/ui`)
   - Total del período, Pagado, Pendiente, Vencidos, barra de progreso `% pagado` (`.stat--wide`).
   - Calcular sobre el resultado cargado/filtrado; números en mono.
4. **Toolbar de tabla**
   - Resumen/selección: `N vencimientos`, selección con suma parcial y acciones masivas (`Copiar`, `Marcar pagados` si se implementa, `Eliminar`).
   - Mantener la regla actual: copiar/eliminar operan sobre filas seleccionadas.
5. **Tabla / grilla**
6. **Footer de tabla**
   - Conteo por estado (`pagados · pendientes · vencidos`) y paginación.
7. **Estados auxiliares**
   - Vacío: “No hay vencimientos entre…” con CTA copiar.
   - Errores/éxito: notificación existente (`Notificacion`) o toast del tema; evitar duplicar mecanismos.

## 2.1. Diagrama de componentes y zonas de pantalla

```text
┌─ Página /finanzas/vencimientos (page.tsx) ─────────────────────────────────────────────┐
│  Orquesta estado, carga, filtros, selección y acciones                                 │
│                                                                                        │
│  ┌─ PageHeader (@/components/ui) [reutilizar] ─────────────────────────────────────┐  │
│  │ Breadcrumb: Finanzas / Vencimientos                                              │  │
│  │ Acciones: [Copiar del mes anterior]  [+ Agregar vencimiento]                     │  │
│  └──────────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                        │
│  ┌─ VencimientosFiltros (Filtros.tsx) [adaptar] ────────────────────────────────────┐  │
│  │ Desde [DD/MM/YYYY]  Hasta [DD/MM/YYYY]  [◀ Mes ▶]                               │  │
│  │ Tipo [chips ▾]  Anual (Todos/Sí/No)  Pagado (Todos/Sí/No)  [Limpiar] [Buscar]    │  │
│  └──────────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                        │
│  ┌─ StatsCluster (@/components/ui) [reutilizar] ───────────────────────────────────┐  │
│  │ [Total período] [Pagado] [Pendiente] [Vencidos] [barra % pagado — wide]        │  │
│  └──────────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                        │
│  ┌─ VencimientosTable / VencimientoGrilla.tsx (MRT) [reescribir] ──────────────────┐  │
│  │ ┌─ Toolbar [nuevo/adaptar] ────────────────────────────────────────────────────┐ │  │
│  │ │ N vencimientos · N seleccionados ($ suma)      [Copiar] [Eliminar]          │ │  │
│  │ └──────────────────────────────────────────────────────────────────────────────┘ │  │
│  │ ┌─ Cabecera + filas MRT ───────────────────────────────────────────────────────┐ │  │
│  │ │ [ ] Estado | Vencimiento | Fecha | Monto | Anual | Pago | Comprob. | Acc.   │ │  │
│  │ │ [ ] Pill    Cat·Subcat   DD/MM   $ mono  Pill/—  fecha   📎 N     ✎ ⧉ 🗑  │ │  │
│  │ │             detalle      s/confirmar          $ real     └─ abre popover     │ │  │
│  │ │ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  separador "Hoy" (si aplica)  ─ ─ ─ ─ ─ ─ ─ ─ ─ │ │  │
│  │ └──────────────────────────────────────────────────────────────────────────────┘ │  │
│  │ ┌─ Footer [nuevo/adaptar] ─────────────────────────────────────────────────────┐ │  │
│  │ │ X pagados · Y pendientes · Z vencidos                    Paginación < 1 2 > │ │  │
│  │ └──────────────────────────────────────────────────────────────────────────────┘ │  │
│  │ Estado vacío: "No hay vencimientos entre..." + CTA copiar                        │  │
│  └──────────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                        │
│  Notificacion (existente) [reutilizar] → feedback éxito/error                          │
└────────────────────────────────────────────────────────────────────────────────────────┘

Overlays / modales (montados por page.tsx; fuera del flujo de la tabla)
┌──────────────────────────────┐  ┌────────────────────────────────────────────┐
│ CopiarModal [adaptar]        │  │ AgregarEditarModal [adaptar]               │
│ - Mes de destino [MM/YYYY]   │  │ - Datos del vencimiento                   │
│ - Conserva día original      │  │ - ComprobantesSection [adaptar] (plegable) │
│ [Cancelar] [Copiar]          │  │ [Cancelar] [Guardar]                       │
└──────────────────────────────┘  └────────────────────────────────────────────┘
┌──────────────────────────────┐  ┌────────────────────────────────────────────┐
│ CrearPagoModal [adaptar]     │  │ ComprobantesPopover.tsx [adaptar]          │
│ - Vincular/crear movimiento  │  │ - Anclado a celda "Comprobantes"           │
│   de pago                    │  │ - Lista, descarga, estado carga/error      │
└──────────────────────────────┘  └────────────────────────────────────────────┘
┌──────────────────────────────┐
│ Confirmación eliminar        │
│ [adaptar] (dialog/confirm)   │
└──────────────────────────────┘
```

| Componente | Estado | Zona / responsabilidad |
|---|---|---|
| `src/app/finanzas/vencimientos/page.tsx` | adaptar | Compone el frame; maneja estado, carga, filtros, selección y acciones. |
| `PageHeader` (`@/components/ui`) | reutilizar | Cabecera: breadcrumb `Finanzas / Vencimientos` y acciones principales. |
| `Filtros.tsx` | adaptar | Tira de control: rango desde/hasta, navegación de mes, tipo, tristates anual/pagado, limpiar/buscar. |
| `StatsCluster` (`@/components/ui`) | reutilizar | KPIs del período filtrado + barra `% pagado`. |
| `VencimientoGrilla.tsx` (o `VencimientosTable`) | reescribir | Tabla MRT principal: columnas, selección, separador "Hoy", estados de carga/vacío. |
| `Toolbar.tsx` | adaptar/nuevo | Toolbar de tabla: conteo, selección, suma parcial y acciones masivas. |
| `TableFooter` (en la tabla) | nuevo/adaptar | Conteo por estado y paginación. |
| `ComprobantesPopover.tsx` | adaptar | Popover anclado a la celda de comprobantes: lista y descarga. |
| `CopiarModal.tsx` | adaptar | Modal de copiado masivo con destino mes/año (`MM/YYYY`). |
| `AgregarEditarModal.tsx` | adaptar | Modal de alta/edición del vencimiento. |
| `ComprobantesSection.tsx` | adaptar | Sección de comprobantes dentro del modal de alta/edición. |
| `CrearPagoModal.tsx` | adaptar | Modal para crear/vincular movimiento de pago. |
| Confirmación eliminar | adaptar | Confirmación antes de borrar (hoy `window.confirm`). |
| `Notificacion` | reutilizar | Mensajes de éxito/error existentes. |

## 3. Tabla: migración DataGrid → MRT

Reemplazar `VencimientoGrilla` (`@mui/x-data-grid`) por MRT usando `mrtTableProps`/`MRT_*` (`src/components/ui/table/mrtTable.ts`), como referencia de Movimientos/Buscar.

### Columnas (mockup)
- Selección (checkbox).
- **Estado**: `Pill` por estado calculado (`Pagado`, `Vencido`, `Vence en N días`, `Pendiente`). Nunca pintar la fila completa.
- **Vencimiento**: `Categoría · Subcategoría` + detalle secundario (`comentarios`/cuota cuando aplique).
- **Fecha**: `DD/MM/YYYY`; si `fechaConfirmada === false`, mostrar badge `sin confirmar` + fecha (sin cursiva como único indicador).
- **Monto**: numérico, alineado a la derecha, mono, moneda `$`.
- **Anual**: `Pill outline "Anual"` o `—`.
- **Pago**: fecha de pago; si el monto pagado difiere, mostrar monto real secundario; link/acción para ver movimiento cuando exista relación.
- **Comprobantes**: botón con contador (`paperclip + N`) que abre popover; `—` cuando no hay.
- **Acciones** (hover/focus): editar, copiar al mes siguiente, eliminar.

### Comportamientos
- Orden inicial: fecha ascendente.
- Fila separadora **“Hoy”** insertada según la fecha actual (solo cuando el rango la incluye), como en el mockup.
- Selección de filas + suma parcial de montos seleccionados.
- Paginación (50 por defecto, opciones como hoy).
- Densidad compacta equivalente (`--row-h`).
- Estados de carga: skeleton/estado de carga coherente con el tema.

### Cálculo de estado (reutilizar lógica actual, cambiar presentación)
- `pago` presente => Pagado.
- Sin pago y fecha <= hoy+1 según regla actual => Vencido / urgente; ajustar a las etiquetas del mockup (`Vencido`, `Vence en N días`, `Pendiente`).
- La lógica actual usa `dayjs.utc(...).startOf('day')` y clases `row-pagado/warning/danger`; pasarla a una función pura que devuelva `{ label, variant, icon }` para el `Pill`.

## 4. Componentes a tocar / crear

- `src/app/finanzas/vencimientos/page.tsx`
  - Armar el frame con `PageHeader` + filtros + stats + tabla.
  - Quitar layout ad-hoc (`Box padding={2}`) y alinear con el patrón de páginas migradas.
  - Revisar `LocalizationProvider`: ya existe en `ClientProviders`; dejar uno solo.
- `src/components/vencimientos/Filtros/Filtros.tsx` (+ styles)
  - Reestilar al mockup. Mantener payload `BuscarVencimientosPayload`.
  - Tristates visuales (no checkbox indeterminado MUI plano) según mockup.
- `src/components/vencimientos/VencimientoGrilla/VencimientoGrilla.tsx`
  - Reescribir a MRT o reemplazar por `VencimientosTable` nuevo.
- `src/components/vencimientos/VencimientoGrilla/Toolbar/Toolbar.tsx`
  - Eliminar dependencia de `@mui/x-data-grid` toolbar slot; pasar a toolbar propia.
- `src/components/vencimientos/VencimientoGrilla/ComprobantesPopover.tsx`
  - Rework al popover del mockup: header (`N comprobantes · subcategoría` + “Gestionar”), lista con ícono/tipo, nombre, meta de error, acción descargar/estado cargando/disabled.
- `src/components/vencimientos/CopiarModal/CopiarModal.tsx`
  - Implementar selector **mes/año** (coincidir con mockup):
    ```tsx
    <DatePicker views={['year', 'month']} openTo="month" format="MM/YYYY" ... />
    ```
  - Label `Mes de destino`; ayuda “Solo se elige mes y año: se conserva el día de cada vencimiento”.
  - Mantener `onCopiar(fecha: Date)`: el handler actual y la server action ya usan solo mes/año.
  - Ajustar título/copy si corresponde (“Copiar vencimientos” como en mockup).
- `src/components/vencimientos/AgregarEditarModal/AgregarEditarModal.tsx`, `ComprobantesSection.tsx`, `CrearPagoModal.tsx`
  - Adaptar al estilo `MuiDialog` global del tema y a la estructura del mockup (labels con requerido, filas, sección comprobantes plegable, footer con hint).
  - Mantener validaciones y flujo de guardado/subida/eliminación.
- `src/components/vencimientos/vencimientosUtils.ts`
  - Extraer helpers de presentación/estado si simplifica (opcional).

## 5. Datos / lógica a preservar

- Carga de tipos (`obtenerSubCategorias(TipoDeGasto.Fijo)`) y vencimientos (`obtenerVencimientos`).
- Alta/edición (`persistirVencimiento`), borrado (`eliminarVencimiento`), copia (`copiarVencimientos`).
- Carga/descarga/eliminación de comprobantes y límite de upload.
- Búsqueda de movimientos para vincular pago / crear pago relacionado.
- Mensajes de notificación existentes (éxito/error, errores parciales de comprobantes).

## 6. Riesgos / decisiones

- **DataGrid → MRT**: es la parte más grande; conviene hacerlo después de tener el frame y filtros, reutilizando `mrtTableProps`.
- **“Marcar pagados” masivo** (botón del mockup): no existe hoy en la page. Definir si se implementa en esta fase o se deja como acción deshabilitada/oculta hasta tener server action.
- **“Copiar al mes siguiente” por fila** (mockup): hoy la copia es por selección + modal. Definir si la acción de fila precarga selección/mes+1 o abre modal con ese contexto.
- **Separador “Hoy”**: requiere insertar una fila especial o seccionar filas; no romper selección/ids.
- **Pills vs. color de fila**: eliminar `StyledDataGrid` y clases `row-pagado/warning/danger` (regla del sistema).
- **DatePicker mes/año**: el valor sigue siendo fecha completa; no cambiar el contrato de `copiarVencimientos` (ya seguro por usar año/mes).

## 7. Verificación

- `npm run lint` y `npx tsc --noEmit` limpios.
- Comprobar manualmente contra `docs/mockups/finanzas-vencimientos.html`:
  - frame, filtros, stats, toolbar, tabla, footer, vacío.
  - pills de estado (sin filas pintadas), badge `sin confirmar`, badge `Anual`.
  - selección + suma parcial + copiar/eliminar.
  - popover de comprobantes (descarga, error sin ruta, estado cargando).
  - modal copiar con selector mes/año (`MM/YYYY`) y copia correcta (conserva día).
  - modales alta/edición/confirmación con estilos del tema.
- Confirmar que no quedan imports de `@mui/x-data-grid` en componentes de vencimientos (la dependencia global se elimina recién al migrar Presupuesto también, ver `plan-rediseno-tema.md`).
