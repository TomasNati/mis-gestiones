'use client';

import { GastoEstimadoAnualUI, GastoEstimadoDB, GastoEstimadoItemDelMes, months } from '@/lib/definitions';
import { transformNumberToCurrenty } from '@/lib/helpers';
import { persistirGastoEstimado } from '@/lib/orm/actions';
import { AnioConMeses } from '../comun/seleccionadorPeriodoHelper';
import { EntidadNombre } from '@/components/comun/EntidadNombre';
import {
  MaterialReactTable,
  MRT_ExpandButton,
  useMaterialReactTable,
  type MRT_ColumnDef,
  type MRT_Row,
  type MRT_RowSelectionState,
} from 'material-react-table';
import { Box } from '@mui/material';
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

type Row = GastoEstimadoAnualUI & { categoriaNombre?: string };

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

const matchesText = (row: Row, q: string) => {
  if (!q) return true;
  const hay = `${row.descripcion} ${row.categoriaNombre || ''}`.toLowerCase();
  return hay.includes(q.toLowerCase());
};

export const getStatusForMonth = (row: GastoEstimadoAnualUI, mes: string): EstadoPresupuesto | null => {
  const item = row[mes] as GastoEstimadoItemDelMes | undefined;
  if (!item) return null;
  return statusOf(item.estimado || 0, item.real || 0);
};

export const getMontoMes = (row: GastoEstimadoAnualUI, mes: string, field: 'estimado' | 'real') => {
  const item = row[mes] as GastoEstimadoItemDelMes | undefined;
  return item?.[field] || 0;
};

const groupHasPendingChanges = (row: MRT_Row<Row>, meses: string[]) =>
  row.getLeafRows().some((leaf) =>
    meses.some((mes) => Boolean((leaf.original[mes] as GastoEstimadoItemDelMes | undefined)?.modificado)),
  );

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
  const [rows, setRows] = useState<Row[]>(gastos as Row[]);
  const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>({});
  const [editingCell, setEditingCell] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const dirtyRef = useRef<Record<string, { before: Row; after: Row }>>({});
  const rowsRef = useRef<Row[]>(rows);
  const gastosRef = useRef<Row[]>(gastos as Row[]);

  useEffect(() => {
    rowsRef.current = rows;
  }, [rows]);

  useEffect(() => {
    gastosRef.current = gastos as Row[];
  }, [gastos]);

  useEffect(() => {
    onRowsChange(rows);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  useEffect(() => {
    onSelectionChange(Object.keys(rowSelection).filter((k) => rowSelection[k]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowSelection]);

  const updateDirtyCount = useCallback(() => {
    onDirtyChange(Object.keys(dirtyRef.current).length);
  }, [onDirtyChange]);

  const markDirty = useCallback(
    (before: Row, after: Row) => {
      const existing = dirtyRef.current[after.id];
      if (!existing) dirtyRef.current[after.id] = { before, after };
      else dirtyRef.current[after.id] = { before: existing.before, after };
      if (JSON.stringify(dirtyRef.current[after.id].before) === JSON.stringify(after)) {
        delete dirtyRef.current[after.id];
      }
      updateDirtyCount();
    },
    [updateDirtyCount],
  );

  const handleEstimateChange = useCallback(
    (rowId: string, mes: string, value: number) => {
      setRows((prev) => {
        const idx = prev.findIndex((r) => r.id === rowId);
        if (idx < 0) return prev;
        const before = prev[idx];
        const item = (before[mes] as GastoEstimadoItemDelMes) || { estimado: 0, real: 0 };
        const after: Row = {
          ...before,
          [mes]: { ...item, estimado: value, modificado: true },
        };
        markDirty(before, after);
        return prev.map((r) => (r.id === rowId ? after : r));
      });
    },
    [markDirty],
  );

  const discard = useCallback(() => {
    setRows(gastosRef.current);
    dirtyRef.current = {};
    onDirtyChange(0);
  }, [onDirtyChange]);

  const mesesVisibles = useMemo(() => aniosYMesesAMostrar.flatMap(({ meses }) => meses), [aniosYMesesAMostrar]);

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

  const allMonths = useMemo(() => aniosYMesesAMostrar.flatMap(({ meses }) => meses), [aniosYMesesAMostrar]);

  const visibleMonthCols = useMemo(() => {
    const selected = new Set(mesesElegidos);
    return allMonths.filter((m) => selected.has(m));
  }, [allMonths, mesesElegidos]);

  const filteredRows = useMemo(() => {
    const q = filters.texto.trim().toLowerCase();
    return rows.filter((r) => {
      if (!matchesText(r, q)) return false;
      if (filters.estados.length > 0) {
        const matchesEstado = visibleMonthCols.some((mes) => {
          const st = getStatusForMonth(r, mes);
          return !!st && filters.estados.includes(st);
        });
        if (!matchesEstado) return false;
      }
      return true;
    });
  }, [rows, filters, visibleMonthCols]);

  const columns = useMemo<MRT_ColumnDef<Row>[]>(() => {
    const base: MRT_ColumnDef<Row>[] = [
      {
        id: 'categoriaNombre',
        header: 'Categoría',
        accessorFn: (row) => row.categoriaNombre || '',
        enableGrouping: true,
      },
    ];

    const monthCols: MRT_ColumnDef<Row>[] = visibleMonthCols.map((mes) => ({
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
      enableGrouping: false,
      aggregationFn: (_columnId, leafRows) =>
        leafRows.reduce((acc, row) => acc + getMontoMes(row.original, mes, 'estimado'), 0),
      muiTableHeadCellProps: {
        align: 'right',
        sx: mes === mesActualNombre ? styles.monthHeaderCurrent : undefined,
      },
      muiTableBodyCellProps: ({ row }) => {
        const item = row.original[mes] as GastoEstimadoItemDelMes | undefined;
        const isEditing = editingCell === `${row.original.id}-${mes}`;
        return {
          align: 'right',
          sx: { ...MRT_NUMERIC_CELL_SX, ...styles.monthBodyCell(item?.modificado || isEditing) },
        };
      },
      AggregatedCell: ({ row }) => {
        const leafs = row.getLeafRows().map((lr) => lr.original);
        const estimado = leafs.reduce((acc: number, r: Row) => acc + getMontoMes(r, mes, 'estimado'), 0);
        const real = leafs.reduce((acc: number, r: Row) => acc + getMontoMes(r, mes, 'real'), 0);
        return (
          <Box sx={styles.categoryAmountBox}>
            {filters.vista !== 'real' ? <Box sx={styles.categoryEstimado}>{formatMoney(estimado)}</Box> : null}
            {filters.vista !== 'estimado' ? <Box sx={styles.categoryReal}>{formatMoney(real)}</Box> : null}
          </Box>
        );
      },
      Cell: ({ row }) => {
        const r = row.original;
        const item = r[mes] as GastoEstimadoItemDelMes | undefined;
        const estimado = item?.estimado || 0;
        const real = item?.real || 0;
        const st = statusOf(estimado, real);
        const showEstimado = filters.vista !== 'real';
        const showReal = filters.vista !== 'estimado';
        const inactiveNoData = !r.activo && !estimado && !real;
        const isEditing = editingCell === `${r.id}-${mes}`;
        return (
          <Box
            onDoubleClick={() => setEditingCell(`${r.id}-${mes}`)}
            sx={styles.editableCell}
            title={isEditing ? undefined : st ? percentLabel(estimado, real) : undefined}
          >
            {isEditing ? (
              <Box component="span" sx={styles.estimateInputShell}>
                <input
                  type="number"
                  defaultValue={estimado || ''}
                  autoFocus
                  aria-label={`Estimado ${r.descripcion} ${mes}`}
                  style={styles.estimateInput}
                  onFocus={(e) => e.currentTarget.select()}
                  onBlur={(e) => {
                    setEditingCell(null);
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
              </Box>
            ) : (
              <>
                {showEstimado ? (
                  <Box sx={styles.estimadoValue(item?.modificado)}>
                    {inactiveNoData ? <span style={styles.noData}>—</span> : formatMoney(estimado)}
                  </Box>
                ) : null}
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
              </>
            )}
          </Box>
        );
      },
      Footer: () => {
        const totalEst = filteredRows.reduce((acc, r) => acc + getMontoMes(r, mes, 'estimado'), 0);
        const totalReal = filteredRows.reduce((acc, r) => acc + getMontoMes(r, mes, 'real'), 0);
        return (
          <Box sx={styles.footerBox}>
            {filters.vista !== 'real' ? <Box sx={styles.footerEstimado}>{formatMoney(totalEst)}</Box> : null}
            {filters.vista !== 'estimado' ? <Box sx={styles.footerReal}>{formatMoney(totalReal)}</Box> : null}
          </Box>
        );
      },
    }));

    const promedioCol: MRT_ColumnDef<Row> = {
      id: 'promedio',
      header: 'Promedio',
      accessorFn: (row) => calcPromedio(row, allMonths, 'estimado'),
      size: columnWidths.promedio,
      grow: false,
      enableGrouping: false,
      aggregationFn: (_columnId, leafRows) =>
        leafRows.reduce((acc, row) => acc + calcPromedio(row.original, allMonths, 'estimado'), 0),
      muiTableHeadCellProps: { align: 'right' },
      muiTableBodyCellProps: { align: 'right', sx: { ...MRT_NUMERIC_CELL_SX, ...styles.promedioBodyCell } },
      AggregatedCell: ({ row }) => {
        const leafs = row.getLeafRows().map((lr) => lr.original);
        const est = leafs.reduce((acc: number, r: Row) => acc + calcPromedio(r, allMonths, 'estimado'), 0);
        const real = leafs.reduce((acc: number, r: Row) => acc + calcPromedio(r, allMonths, 'real'), 0);
        return (
          <Box sx={styles.categoryAmountBox}>
            {filters.vista !== 'real' ? <Box sx={styles.categoryEstimado}>{formatMoney(est)}</Box> : null}
            {filters.vista !== 'estimado' ? <Box sx={styles.categoryReal}>{formatMoney(real)}</Box> : null}
          </Box>
        );
      },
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
        const est = filteredRows.reduce((acc, r) => acc + calcPromedio(r, allMonths, 'estimado'), 0);
        const real = filteredRows.reduce((acc, r) => acc + calcPromedio(r, allMonths, 'real'), 0);
        return (
          <Box sx={styles.footerBox}>
            {filters.vista !== 'real' ? <Box sx={styles.footerEstimado}>{formatMoney(est)}</Box> : null}
            {filters.vista !== 'estimado' ? <Box sx={styles.footerReal}>{formatMoney(real)}</Box> : null}
          </Box>
        );
      },
    };

    return [...base, ...monthCols, promedioCol];
  }, [allMonths, visibleMonthCols, mesActualNombre, filters.vista, filteredRows, handleEstimateChange, editingCell]);

  const columnOrder = useMemo(
    () => [
      'mrt-row-select',
      'mrt-row-expand',
      ...visibleMonthCols.map((mes) => `mes_${mes}`),
      'promedio',
    ],
    [visibleMonthCols],
  );

  const table = useMaterialReactTable({
    columns,
    data: filteredRows,
    initialState: { density: 'compact', expanded: true },
    state: {
      rowSelection,
      grouping: ['categoriaNombre'],
      // Explícito para respetar el orden del selector de período (MRT si no agrega
      // las columnas nuevas al final) y dejar la selección antes de Categoría.
      columnOrder,
      isLoading: isLoading || isSaving,
      showProgressBars: isLoading || isSaving,
    },
    onRowSelectionChange: setRowSelection,
    enableRowSelection: (row) => !row.getIsGrouped(),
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
    enableGrouping: true,
    groupedColumnMode: 'remove',
    enableExpanding: true,
    displayColumnDefOptions: {
      'mrt-row-select': {
        size: 44,
      },
      'mrt-row-expand': {
        header: 'Categoría',
        size: columnWidths.descripcion,
        Footer: () => <Box sx={styles.totalFooter}>Total</Box>,
        Cell: ({ row, table, staticRowIndex }) => {
          if (!row.getIsGrouped()) {
            const r = row.original;
            return (
              <Box sx={styles.descriptionCell(false)}>
                <Box sx={styles.descriptionText(false)}>
                  <EntidadNombre nombre={r.descripcion} active={r.activo} />
                </Box>
                {!r.activo ? (
                  <Box component="span" sx={styles.inactiveBadge}>
                    Inactiva
                  </Box>
                ) : null}
              </Box>
            );
          }
          return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <MRT_ExpandButton row={row} table={table} staticRowIndex={staticRowIndex} />
              <Box component="span" sx={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                {String(row.groupingValue ?? '')}
              </Box>
              <Box component="span" sx={styles.categoryCount}>
                {row.getLeafRows().length}
              </Box>
            </Box>
          );
        },
      },
    },
    layoutMode: 'grid-no-grow',
    ...mrtTableStyleProps({ surface: MRT_SURFACE_PAGE }),
    muiTableContainerProps: { sx: styles.tableContainer },
    muiTableProps: { size: 'small', sx: styles.table },
    muiTableBodyProps: { sx: styles.tableBody },
    muiTableBodyRowProps: ({ row }) => {
      const isCategoryRow = row.getIsGrouped();
      return {
        hover: false,
        className: isCategoryRow ? 'mrt-group-row' : undefined,
        sx: styles.bodyRow(
          isCategoryRow,
          row.original.activo,
          isCategoryRow && groupHasPendingChanges(row, allMonths),
        ),
      };
    },
    muiTableHeadCellProps: { sx: styles.headCell },
  });

  return <MaterialReactTable table={table} />;
};
