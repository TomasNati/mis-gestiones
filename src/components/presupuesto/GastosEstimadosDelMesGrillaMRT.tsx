'use client';

import { GastoEstimadoAnualUI, GastoEstimadoDB, GastoEstimadoItemDelMes, months } from '@/lib/definitions';
import { transformNumberToCurrenty } from '@/lib/helpers';
import { persistirGastoEstimado } from '@/lib/orm/actions';
import { AnioConMeses } from '../comun/seleccionadorPeriodoHelper';
import { EntidadNombre } from '@/components/comun/EntidadNombre';
import {
  MaterialReactTable,
  useMaterialReactTable,
  type MRT_ColumnDef,
  type MRT_RowSelectionState,
} from 'material-react-table';
import { Box } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MRT_NUMERIC_CELL_SX, MRT_SURFACE_PAGE, mrtTableStyleProps } from '../ui/table/mrtTable';
import { columnWidths, styles } from './GastosEstimadosDelMesGrillaMRT.styles';
import { statusOf, type EstadoPresupuesto } from '@/lib/presupuesto/gastosEstimadosDelMes';

export type VistaPresupuesto = 'ambos' | 'estimado' | 'real';
export type { EstadoPresupuesto } from '@/lib/presupuesto/gastosEstimadosDelMes';

export interface PresupuestoFilters {
  vista: VistaPresupuesto;
  estados: EstadoPresupuesto[];
  texto: string;
}

interface Props {
  gastos: GastoEstimadoAnualUI[];
  aniosYMesesAMostrar: AnioConMeses[];
  mesesElegidos: string[];
  mesActualNombre: string;
  isLoading: boolean;
  filters: PresupuestoFilters;
  onDirtyChange: (dirtyCount: number) => void;
  onRegisterActions: (actions: { save: () => Promise<void>; discard: () => void; isSaving: boolean }) => void;
  onRowsChange: (rows: GastoEstimadoAnualUI[]) => void;
  onSelectionChange: (ids: string[]) => void;
  onSaveSuccess: (rows: GastoEstimadoAnualUI[], savedCount: number) => void;
}

const statusColor: Record<EstadoPresupuesto, string> = {
  dentro: 'var(--success)',
  cerca: 'var(--accent)',
  marginal: 'var(--text-tertiary)',
  'levemente-pasado': 'var(--attention)',
  pasado: 'var(--danger)',
  'muy-pasado': 'var(--done)',
};

const statusLabel = (s: EstadoPresupuesto) => {
  if (s === 'muy-pasado') return 'Muy pasado';
  if (s === 'pasado') return 'Pasado';
  if (s === 'levemente-pasado') return 'Levemente pasado (< 5 %)';
  if (s === 'marginal') return 'Marginal (< $20.000 est. y real)';
  if (s === 'cerca') return 'Cerca del límite';
  return 'Dentro';
};

const percentLabel = (estimado: number, real: number) => {
  if (!estimado) return 'Sin estimado';
  return `Real ${Math.round((real / estimado) * 100)} % del estimado`;
};

const formatMoney = (n: number) => (n ? transformNumberToCurrenty(Math.round(n), 0) : '—');

const isCategory = (row: GastoEstimadoAnualUI) => !!row.dbId?.startsWith('categoria');

const matchesText = (row: GastoEstimadoAnualUI, q: string) =>
  !q || row.descripcion.toLowerCase().includes(q.toLowerCase());

export const getStatusForMonth = (row: GastoEstimadoAnualUI, mes: string): EstadoPresupuesto | null => {
  const item = row[mes] as GastoEstimadoItemDelMes | undefined;
  if (!item) return null;
  return statusOf(item.estimado || 0, item.real || 0);
};

export const getMontoMes = (row: GastoEstimadoAnualUI, mes: string, field: 'estimado' | 'real') => {
  const item = row[mes] as GastoEstimadoItemDelMes | undefined;
  return item?.[field] || 0;
};

export const calcPromedio = (row: GastoEstimadoAnualUI, meses: string[], field: 'estimado' | 'real') => {
  if (!meses.length) return 0;
  const total = meses.reduce((acc, m) => acc + getMontoMes(row, m, field), 0);
  return total / meses.length;
};

export { statusOf, statusColor, statusLabel };

export const GastosEstimadosDelMesGrillaMRT = ({
  gastos,
  aniosYMesesAMostrar,
  mesesElegidos,
  mesActualNombre,
  isLoading,
  filters,
  onDirtyChange,
  onRegisterActions,
  onRowsChange,
  onSelectionChange,
  onSaveSuccess,
}: Props) => {
  const [rows, setRows] = useState<GastoEstimadoAnualUI[]>(gastos);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    gastos.filter((g) => g.colapsado && isCategory(g)).forEach((g) => (init[g.id] = true));
    return init;
  });
  const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>({});
  const [isSaving, setIsSaving] = useState(false);
  const dirtyRef = useRef<Record<string, { before: GastoEstimadoAnualUI; after: GastoEstimadoAnualUI }>>({});
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const gastosRef = useRef(gastos);
  gastosRef.current = gastos;

  useEffect(() => {
    onDirtyChange(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gastos]);

  useEffect(() => {
    onRowsChange(rows);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  useEffect(() => {
    onSelectionChange(Object.keys(rowSelection).filter((k) => rowSelection[k]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowSelection]);

  const mesesVisibles = useMemo(() => aniosYMesesAMostrar.flatMap(({ meses }) => meses), [aniosYMesesAMostrar]);

  const updateDirtyCount = useCallback(() => {
    onDirtyChange(Object.keys(dirtyRef.current).length);
  }, [onDirtyChange]);

  const markDirty = useCallback(
    (before: GastoEstimadoAnualUI, after: GastoEstimadoAnualUI) => {
      const existing = dirtyRef.current[after.id];
      if (!existing) dirtyRef.current[after.id] = { before, after };
      else dirtyRef.current[after.id] = { before: existing.before, after };
      // if equal to before, remove
      if (JSON.stringify(dirtyRef.current[after.id].before) === JSON.stringify(after)) {
        delete dirtyRef.current[after.id];
      }
      updateDirtyCount();
    },
    [updateDirtyCount],
  );

  const recomputeCategoryTotals = useCallback((allRows: GastoEstimadoAnualUI[], categoriaId: string, mes: string) => {
    const children = allRows.filter((r) => r.categoriaId === categoriaId && !isCategory(r));
    const totalEstimado = children.reduce((acc, r) => acc + getMontoMes(r, mes, 'estimado'), 0);
    const totalReal = children.reduce((acc, r) => acc + getMontoMes(r, mes, 'real'), 0);
    return { totalEstimado, totalReal };
  }, []);

  const handleEstimateChange = useCallback(
    (rowId: string, mes: string, value: number) => {
      setRows((prev) => {
        const idx = prev.findIndex((r) => r.id === rowId);
        if (idx < 0) return prev;
        const before = prev[idx];
        const item = (before[mes] as GastoEstimadoItemDelMes) || { estimado: 0, real: 0 };
        const after: GastoEstimadoAnualUI = {
          ...before,
          [mes]: { ...item, estimado: value, modificado: true },
        };
        const next = prev.map((r) => (r.id === rowId ? after : r));
        // update category total
        if (before.categoriaId) {
          const catIdx = next.findIndex((r) => r.id === before.categoriaId);
          if (catIdx >= 0) {
            const cat = next[catIdx];
            const { totalEstimado, totalReal } = recomputeCategoryTotals(next, before.categoriaId, mes);
            const catItem = (cat[mes] as GastoEstimadoItemDelMes) || { estimado: 0, real: 0 };
            next[catIdx] = { ...cat, [mes]: { ...catItem, estimado: totalEstimado, real: totalReal } };
          }
        }
        markDirty(before, after);
        return next;
      });
    },
    [markDirty, recomputeCategoryTotals],
  );

  const discard = useCallback(() => {
    setRows(gastosRef.current);
    dirtyRef.current = {};
    onDirtyChange(0);
  }, [onDirtyChange]);

  const save = useCallback(async () => {
    const dirtyEntries = Object.values(dirtyRef.current);
    if (!dirtyEntries.length) return;
    const savedCount = dirtyEntries.length;
    setIsSaving(true);
    try {
      for (const { before, after } of dirtyEntries) {
        for (const mes of mesesVisibles) {
          const item = after[mes] as GastoEstimadoItemDelMes | undefined;
          const beforeItem = before[mes] as GastoEstimadoItemDelMes | undefined;
          if (!item?.modificado) continue;
          const anioEntry = aniosYMesesAMostrar.find(({ meses }) => meses.includes(mes));
          if (!anioEntry) continue;
          const payload: GastoEstimadoDB = {
            id: (beforeItem?.gastoEstimadoDBId as string) || item.gastoEstimadoDBId,
            subcategoriaId: after.id as string,
            monto: item.estimado as number,
            mes: months.indexOf(mes),
            anio: anioEntry.anio,
          };
          await persistirGastoEstimado(payload);
          item.modificado = false;
          if (!item.gastoEstimadoDBId && payload.id) item.gastoEstimadoDBId = payload.id;
        }
      }
      dirtyRef.current = {};
      onDirtyChange(0);
      onSaveSuccess(rowsRef.current, savedCount);
    } finally {
      setIsSaving(false);
    }
  }, [aniosYMesesAMostrar, mesesVisibles, onDirtyChange, onSaveSuccess]);

  useEffect(() => {
    onRegisterActions({ save, discard, isSaving });
  }, [save, discard, isSaving, onRegisterActions]);

  const filteredRows = useMemo(() => {
    const q = filters.texto.trim().toLowerCase();
    const cats = rows.filter(isCategory);
    const result: GastoEstimadoAnualUI[] = [];
    for (const cat of cats) {
      const children = rows.filter((r) => r.categoriaId === cat.id);
      const catMatches = matchesText(cat, q);
      const matchingChildren = children.filter((ch) => {
        if (!catMatches && !matchesText(ch, q)) return false;
        if (filters.estados.length > 0) {
          // keep child if any selected visible month matches selected estado? use mesActualNombre? better any of mesesElegidos
          const refMes = mesesElegidos.includes(mesActualNombre)
            ? mesActualNombre
            : mesesElegidos[mesesElegidos.length - 1];
          const st = refMes ? getStatusForMonth(ch, refMes) : null;
          if (!st || !filters.estados.includes(st)) return false;
        }
        return true;
      });
      const anyChildMatch = matchingChildren.length > 0;
      if (!catMatches && !anyChildMatch) continue;
      // when filtering by estado, hide category unless has matching children
      if (filters.estados.length > 0 && !anyChildMatch) continue;
      result.push(cat);
      if (!collapsed[cat.id]) {
        const kids =
          q || filters.estados.length > 0
            ? catMatches && filters.estados.length === 0
              ? children.filter((c) => matchesText(c, q) || catMatches)
              : matchingChildren
            : children;
        // but when cat matches text and no estado filter, show all its children
        const finalKids = q && catMatches && filters.estados.length === 0 ? children : kids;
        result.push(...finalKids);
      }
    }
    return result;
  }, [rows, collapsed, filters, mesesElegidos, mesActualNombre]);

  const allMonths = useMemo(() => aniosYMesesAMostrar.flatMap(({ meses }) => meses), [aniosYMesesAMostrar]);

  const visibleMonthCols = useMemo(() => {
    const selected = new Set(mesesElegidos);
    return allMonths.filter((m) => selected.has(m));
  }, [allMonths, mesesElegidos]);

  const columns = useMemo<MRT_ColumnDef<GastoEstimadoAnualUI>[]>(() => {
    const base: MRT_ColumnDef<GastoEstimadoAnualUI>[] = [
      {
        id: 'descripcion',
        header: 'Categoría / Subcategoría',
        accessorFn: (row) => row.descripcion,
        size: columnWidths.descripcion,
        grow: false,
        Cell: ({ row }) => {
          const r = row.original;
          const cat = isCategory(r);
          return (
            <Box sx={styles.descriptionCell(cat)}>
              {cat ? (
                <Box
                  component="button"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCollapsed((p) => ({ ...p, [r.id]: !p[r.id] }));
                  }}
                  sx={styles.collapseButton}
                  aria-label={collapsed[r.id] ? 'Expandir' : 'Colapsar'}
                >
                  {collapsed[r.id] ? <ChevronRightIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                </Box>
              ) : null}
              <Box sx={styles.descriptionText(cat)}>
                <EntidadNombre nombre={r.descripcion} active={r.activo} />
              </Box>
              {cat ? (
                <Box component="span" sx={styles.categoryCount}>
                  {rows.filter((x) => x.categoriaId === r.id).length}
                </Box>
              ) : null}
              {!r.activo && !cat ? (
                <Box component="span" sx={styles.inactiveBadge}>
                  Inactiva
                </Box>
              ) : null}
            </Box>
          );
        },
        Footer: () => <Box sx={styles.totalFooter}>Total</Box>,
      },
    ];

    const monthCols: MRT_ColumnDef<GastoEstimadoAnualUI>[] = visibleMonthCols.map((mes) => ({
      id: `mes_${mes}`,
      header: mes,
      Header: () => (
        <Box component="span" sx={styles.monthHeader}>
          <span>{mes}</span>
          {mes === mesActualNombre ? <Box component="span" sx={styles.currentDot} /> : null}
        </Box>
      ),
      accessorFn: (row) => getMontoMes(row, mes, 'estimado'),
      size: columnWidths.mes,
      grow: false,
      muiTableHeadCellProps: {
        align: 'right',
        sx: mes === mesActualNombre ? styles.monthHeaderCurrent : undefined,
      },
      muiTableBodyCellProps: ({ row }) => {
        const item = row.original[mes] as GastoEstimadoItemDelMes | undefined;
        return { align: 'right', sx: { ...MRT_NUMERIC_CELL_SX, ...styles.monthBodyCell(item?.modificado) } };
      },
      Cell: ({ row }) => {
        const r = row.original;
        const item = r[mes] as GastoEstimadoItemDelMes | undefined;
        const estimado = item?.estimado || 0;
        const real = item?.real || 0;
        const st = statusOf(estimado, real);
        const showEstimado = filters.vista !== 'real';
        const showReal = filters.vista !== 'estimado';
        if (isCategory(r)) {
          return (
            <Box sx={styles.categoryAmountBox}>
              {showEstimado ? <Box sx={styles.categoryEstimado}>{formatMoney(estimado)}</Box> : null}
              {showReal ? <Box sx={styles.categoryReal}>{formatMoney(real)}</Box> : null}
            </Box>
          );
        }
        const inactiveNoData = !r.activo && !estimado && !real;
        return (
          <Box
            onDoubleClick={() => {
              const el = document.getElementById(`edit-${r.id}-${mes}`) as HTMLInputElement | null;
              if (el) {
                el.value = String(estimado || '');
                el.style.display = 'block';
                el.focus();
                el.select();
              }
            }}
            sx={styles.editableCell}
            title={st ? percentLabel(estimado, real) : undefined}
          >
            {showEstimado ? (
              <Box sx={styles.estimadoValue(item?.modificado)}>
                {inactiveNoData ? <span style={styles.noData}>—</span> : formatMoney(estimado)}
              </Box>
            ) : null}
            <input
              id={`edit-${r.id}-${mes}`}
              type="number"
              defaultValue={estimado || ''}
              style={styles.estimateInput}
              onBlur={(e) => {
                e.currentTarget.style.display = 'none';
                const v = parseFloat(e.currentTarget.value || '0');
                if (v !== estimado) handleEstimateChange(r.id, mes, isNaN(v) ? 0 : v);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                if (e.key === 'Escape') {
                  (e.target as HTMLInputElement).value = String(estimado || '');
                  (e.target as HTMLInputElement).blur();
                }
              }}
            />
            {showReal ? (
              real > 0 || (!inactiveNoData && filters.vista === 'real') ? (
                <Box sx={styles.realValue(st ? statusColor[st] : 'var(--text-tertiary)')}>
                  {st ? <Box component="span" sx={styles.statusDot} /> : null}
                  <span>{formatMoney(real)}</span>
                </Box>
              ) : !showEstimado ? (
                <Box sx={styles.realEmpty}>—</Box>
              ) : null
            ) : null}
          </Box>
        );
      },
      Footer: () => {
        const totalEst = rows.filter(isCategory).reduce((acc, r) => acc + getMontoMes(r, mes, 'estimado'), 0);
        const totalReal = rows.filter(isCategory).reduce((acc, r) => acc + getMontoMes(r, mes, 'real'), 0);
        return (
          <Box sx={styles.footerBox}>
            {filters.vista !== 'real' ? <Box sx={styles.footerEstimado}>{formatMoney(totalEst)}</Box> : null}
            {filters.vista !== 'estimado' ? <Box sx={styles.footerReal}>{formatMoney(totalReal)}</Box> : null}
          </Box>
        );
      },
    }));

    const promedioCol: MRT_ColumnDef<GastoEstimadoAnualUI> = {
      id: 'promedio',
      header: 'Promedio',
      accessorFn: (row) => calcPromedio(row, allMonths, 'estimado'),
      size: columnWidths.promedio,
      grow: false,
      muiTableHeadCellProps: { align: 'right' },
      muiTableBodyCellProps: { align: 'right', sx: { ...MRT_NUMERIC_CELL_SX, ...styles.promedioBodyCell } },
      Cell: ({ row }) => {
        const r = row.original;
        const est = calcPromedio(r, allMonths, 'estimado');
        const real = calcPromedio(r, allMonths, 'real');
        return (
          <Box sx={styles.footerBox}>
            {filters.vista !== 'real' ? <Box>{formatMoney(est)}</Box> : null}
            {filters.vista !== 'estimado' ? <Box sx={styles.promedioReal}>{formatMoney(real)}</Box> : null}
          </Box>
        );
      },
      Footer: () => {
        const cats = rows.filter(isCategory);
        const est = cats.reduce((acc, r) => acc + calcPromedio(r, allMonths, 'estimado'), 0);
        const real = cats.reduce((acc, r) => acc + calcPromedio(r, allMonths, 'real'), 0);
        return (
          <Box sx={styles.footerBox}>
            {filters.vista !== 'real' ? <Box sx={styles.footerEstimado}>{formatMoney(est)}</Box> : null}
            {filters.vista !== 'estimado' ? <Box sx={styles.footerReal}>{formatMoney(real)}</Box> : null}
          </Box>
        );
      },
    };

    return [...base, ...monthCols, promedioCol];
  }, [allMonths, visibleMonthCols, mesActualNombre, filters.vista, rows, collapsed, handleEstimateChange]);

  const columnOrder = useMemo(() => ['mrt-row-select', ...columns.map((c) => c.id as string)], [columns]);

  const table = useMaterialReactTable({
    columns,
    data: filteredRows,
    state: { columnOrder, rowSelection, isLoading: isLoading || isSaving, showProgressBars: isLoading || isSaving },
    onRowSelectionChange: setRowSelection,
    enableRowSelection: true,
    enableSelectAll: true,
    getRowId: (row) => row.id,
    enableStickyHeader: true,
    enableTopToolbar: false,
    enableBottomToolbar: false,
    enablePagination: false,
    enableColumnActions: false,
    enableColumnFilters: false,
    enableSorting: false,
    enableDensityToggle: false,
    enableFullScreenToggle: false,
    enableHiding: false,
    enableExpanding: false,
    layoutMode: 'grid-no-grow',
    ...mrtTableStyleProps({ surface: MRT_SURFACE_PAGE }),
    muiTableContainerProps: { sx: styles.tableContainer },
    muiTableProps: { size: 'small', sx: styles.table },
    muiTableBodyRowProps: ({ row }) => ({
      hover: false,
      sx: styles.bodyRow(isCategory(row.original), row.original.activo, MRT_SURFACE_PAGE),
    }),
    muiTableHeadCellProps: { sx: styles.headCell },
  });

  return <MaterialReactTable table={table} />;
};
