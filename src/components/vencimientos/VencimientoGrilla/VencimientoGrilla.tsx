'use client';

import { useMemo, useState } from 'react';
import {
  MaterialReactTable,
  useMaterialReactTable,
  type MRT_ColumnDef,
  type MRT_RowSelectionState,
} from 'material-react-table';
import { Box, Button, IconButton, Tooltip } from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import AttachFileOutlinedIcon from '@mui/icons-material/AttachFileOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import { ComprobantePagoBusqueda, VencimientoUI } from '@/lib/definitions';
import { formatDate, transformNumberToCurrenty } from '@/lib/helpers';
import { descargarComprobantePago } from '@/lib/api';
import { diaUtc, obtenerEstadoVencimiento } from '@/components/vencimientos/vencimientosUtils';
import { ComprobantesPopover } from './ComprobantesPopover';
import { MRT_NUMERIC_CELL_SX, MRT_SURFACE_PAGE, mrtTableProps } from '@/components/ui/table/mrtTable';
import { Pill } from '@/components/ui';
import type { PillVariant } from '@/components/ui';

type FilaVencimiento = VencimientoUI & { esSeparadorHoy?: false };
type FilaSeparadorHoy = {
  id: '__hoy__';
  esSeparadorHoy: true;
  fecha: Date;
  vencimientosPorDelante: number;
};
type Fila = FilaVencimiento | FilaSeparadorHoy;

interface VencimientosGrillaProps {
  vencimientos: VencimientoUI[];
  comprobantesPorVencimiento: Record<string, ComprobantePagoBusqueda[]>;
  isLoading?: boolean;
  onEdit: (vencimiento: VencimientoUI) => void;
  onDelete: (id: string) => void;
  onDeleteMany?: (ids: string[]) => void;
  onAdd: () => void;
  onCopy: (ids: string[]) => void;
  onCopiarDelMesAnterior?: () => void;
  onCopyNextMonth?: (vencimiento: VencimientoUI) => void;
  onNotificarError: (mensaje: string) => void;
  fechaDesde?: Date | null;
  fechaHasta?: Date | null;
}

const formatARS = (n: number) => `$ ${Math.round(n).toLocaleString('es-AR')}`;

const estadoIcon = (icon: 'check' | 'alert-circle' | 'clock' | null) => {
  if (icon === 'check') return <CheckCircleOutlineIcon sx={{ fontSize: 12 }} />;
  if (icon === 'alert-circle') return <ErrorOutlineIcon sx={{ fontSize: 12 }} />;
  if (icon === 'clock') return <ScheduleOutlinedIcon sx={{ fontSize: 12 }} />;
  return undefined;
};

const partesDescripcion = (descripcion: string): [string, string] => {
  const idx = descripcion.indexOf(' - ');
  if (idx < 0) return ['', descripcion];
  return [descripcion.slice(0, idx), descripcion.slice(idx + 3)];
};

/** Orden fecha ascendente + fila separadora "Hoy" cuando el rango la incluye. */
const construirFilas = (
  vencimientos: VencimientoUI[],
  fechaDesde?: Date | null,
  fechaHasta?: Date | null,
): Fila[] => {
  const ordenados = [...vencimientos].sort((a, b) => {
    const diff = diaUtc(a.fecha).valueOf() - diaUtc(b.fecha).valueOf();
    return diff !== 0 ? diff : (a.id || '').localeCompare(b.id || '');
  });

  const hoy = diaUtc(new Date());
  const desde = fechaDesde ? diaUtc(fechaDesde) : null;
  const hasta = fechaHasta ? diaUtc(fechaHasta) : null;
  const rangoIncluyeHoy = (!desde || !desde.isAfter(hoy)) && (!hasta || !hasta.isBefore(hoy));
  const indicePrimerFuturo = ordenados.findIndex((v) => diaUtc(v.fecha).isAfter(hoy));

  if (!rangoIncluyeHoy || indicePrimerFuturo < 0) {
    return ordenados;
  }

  const vencimientosPorDelante = ordenados.filter((v) => !diaUtc(v.fecha).isBefore(hoy)).length;
  const separador: FilaSeparadorHoy = {
    id: '__hoy__',
    esSeparadorHoy: true,
    fecha: hoy.toDate(),
    vencimientosPorDelante,
  };
  return [...ordenados.slice(0, indicePrimerFuturo), separador, ...ordenados.slice(indicePrimerFuturo)];
};

export const VencimientosGrilla = ({
  vencimientos,
  comprobantesPorVencimiento,
  isLoading,
  onDelete,
  onDeleteMany,
  onEdit,
  onAdd,
  onCopy,
  onCopiarDelMesAnterior,
  onCopyNextMonth,
  onNotificarError,
  fechaDesde,
  fechaHasta,
}: VencimientosGrillaProps) => {
  const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>({});
  const [comprobantesAbiertos, setComprobantesAbiertos] = useState<ComprobantePagoBusqueda[]>([]);
  const [anclaComprobantes, setAnclaComprobantes] = useState<HTMLElement | null>(null);
  const [popoverVencimiento, setPopoverVencimiento] = useState<VencimientoUI | null>(null);
  const [descargando, setDescargando] = useState<string | null>(null);

  const filas = useMemo(() => construirFilas(vencimientos, fechaDesde, fechaHasta), [vencimientos, fechaDesde, fechaHasta]);

  const idsValidos = useMemo(() => new Set(vencimientos.map((v) => v.id).filter(Boolean)), [vencimientos]);
  const rowSelectionActiva = useMemo(
    () => Object.fromEntries(Object.entries(rowSelection).filter(([id, selected]) => selected && idsValidos.has(id))),
    [rowSelection, idsValidos],
  );
  const idsSeleccionados = Object.keys(rowSelectionActiva);
  const seleccionados = useMemo(
    () => vencimientos.filter((v) => v.id && rowSelectionActiva[v.id]),
    [vencimientos, rowSelectionActiva],
  );
  const sumaSeleccion = seleccionados.reduce((acc, v) => acc + (v.monto || 0), 0);

  const conteos = useMemo(() => {
    let pagados = 0;
    let vencidos = 0;
    vencimientos.forEach((v) => {
      if (v.pago) pagados += 1;
      else if (obtenerEstadoVencimiento(v).label === 'Vencido') vencidos += 1;
    });
    return { pagados, pendientes: vencimientos.length - pagados - vencidos, vencidos };
  }, [vencimientos]);

  const handleDescargarComprobante = async (comprobante: ComprobantePagoBusqueda) => {
    setDescargando(comprobante.id);
    try {
      await descargarComprobantePago(comprobante);
    } catch (error: unknown) {
      onNotificarError(error instanceof Error ? error.message : `no se pudo descargar ${comprobante.nombre}`);
    } finally {
      setDescargando(null);
      setAnclaComprobantes(null);
      setComprobantesAbiertos([]);
    }
  };

  const handleEliminarSeleccion = () => {
    if (!idsSeleccionados.length) return;
    if (onDeleteMany) {
      onDeleteMany(idsSeleccionados);
      setRowSelection({});
      return;
    }
    idsSeleccionados.forEach(onDelete);
    setRowSelection({});
  };

  const columns = useMemo<MRT_ColumnDef<Fila>[]>(
    () => [
      {
        id: 'estado',
        header: 'Estado',
        size: 155,
        accessorFn: (row) => (row.esSeparadorHoy ? '' : obtenerEstadoVencimiento(row).label),
        Cell: ({ row }) => {
          const original = row.original;
          if (original.esSeparadorHoy) {
            const meta = new Date(original.fecha).toLocaleDateString('es-AR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              timeZone: 'UTC',
            });
            return (
              <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
                <Box component="span" sx={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: 'var(--accent)' }}>
                  Hoy
                </Box>
                <Box component="span" sx={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
                  {meta} · {original.vencimientosPorDelante} vencimiento{original.vencimientosPorDelante === 1 ? '' : 's'} por delante
                </Box>
              </Box>
            );
          }
          const estado = obtenerEstadoVencimiento(original);
          return (
            <Pill variant={estado.variant as PillVariant} icon={estadoIcon(estado.icon)}>
              {estado.label}
            </Pill>
          );
        },
      },
      {
        id: 'vencimiento',
        header: 'Vencimiento',
        accessorFn: (row) => (row.esSeparadorHoy ? '' : row.subcategoria.descripcion),
        size: 500,
        minSize: 220,
        maxSize: 500,
        grow: false,
        muiTableBodyCellProps: { sx: { maxWidth: 500, whiteSpace: 'normal', overflowWrap: 'anywhere' } },
        Cell: ({ row }) => {
          const original = row.original;
          if (original.esSeparadorHoy) return null;
          const [categoria, subcategoria] = partesDescripcion(original.subcategoria.descripcion);
          return (
            <Box sx={{ minWidth: 0, maxWidth: '100%' }}>
              <Box sx={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 0.5, lineHeight: 1.3 }}>
                {categoria ? <Box component="span" sx={{ color: 'var(--text-tertiary)' }}>{categoria} ·</Box> : null}
                <Box component="span" sx={{ color: 'var(--text-primary)', fontWeight: 500 }}>{subcategoria}</Box>
              </Box>
              {original.comentarios ? (
                <Box sx={{ fontSize: 11.5, color: 'var(--text-tertiary)', lineHeight: 1.35, mt: 0.25, whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
                  {original.comentarios}
                </Box>
              ) : null}
            </Box>
          );
        },
      },
      {
        id: 'fecha',
        header: 'Fecha',
        accessorFn: (row) => diaUtc(row.fecha).valueOf(),
        size: 190,
        muiTableHeadCellProps: { align: 'right', sx: MRT_NUMERIC_CELL_SX },
        muiTableBodyCellProps: { align: 'right', sx: MRT_NUMERIC_CELL_SX },
        Cell: ({ row }) => {
          const original = row.original;
          if (original.esSeparadorHoy) return null;
          return (
            <Box sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.75 }}>
              {!original.fechaConfirmada ? (
                <Box
                  component="span"
                  title="Fecha sin confirmar"
                  sx={{
                    height: 18,
                    px: '6px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    borderRadius: '4px',
                    fontSize: 11,
                    fontFamily: 'var(--font-body)',
                    border: '1px solid var(--attention-border)',
                    backgroundColor: 'var(--attention-soft)',
                    color: 'var(--attention)',
                  }}
                >
                  sin confirmar
                </Box>
              ) : null}
              <Box component="span">{formatDate(original.fecha, false, { timeZone: 'UTC' })}</Box>
            </Box>
          );
        },
      },
      {
        id: 'monto',
        header: 'Monto',
        accessorFn: (row) => (row.esSeparadorHoy ? -1 : row.monto),
        size: 135,
        muiTableHeadCellProps: { align: 'right', sx: MRT_NUMERIC_CELL_SX },
        muiTableBodyCellProps: { align: 'right', sx: MRT_NUMERIC_CELL_SX },
        Cell: ({ row }) => {
          const original = row.original;
          if (original.esSeparadorHoy) return null;
          return (
            <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
              <Box component="span" sx={{ color: 'var(--text-tertiary)', mr: 0.5 }}>$</Box>
              {transformNumberToCurrenty(original.monto, 0)}
            </Box>
          );
        },
      },
      {
        id: 'anual',
        header: 'Anual',
        size: 90,
        accessorFn: (row) => (!row.esSeparadorHoy && row.esAnual ? 'Anual' : ''),
        Cell: ({ row }) => {
          const original = row.original;
          if (original.esSeparadorHoy) return null;
          return original.esAnual ? <Pill variant="accent" outline>Anual</Pill> : <Box component="span" sx={{ color: 'var(--text-tertiary)' }}>—</Box>;
        },
      },
      {
        id: 'pago',
        header: 'Pago',
        size: 220,
        accessorFn: (row) => (row.esSeparadorHoy ? '' : row.pago ? formatDate(row.pago.fecha, false, { timeZone: 'UTC' }) : ''),
        Cell: ({ row }) => {
          const original = row.original;
          if (original.esSeparadorHoy) return null;
          if (!original.pago) return <Box component="span" sx={{ color: 'var(--text-tertiary)' }}>—</Box>;
          const diferencia = original.monto !== original.pago.monto;
          return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, whiteSpace: 'nowrap' }}>
              <Box component="span" sx={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>
                {formatDate(original.pago.fecha, false, { timeZone: 'UTC' })}
              </Box>
              {diferencia ? (
                <Box component="span" sx={{ fontSize: 11.5, color: 'var(--text-tertiary)' }}>
                  · {formatARS(original.pago.monto)}
                </Box>
              ) : null}
            </Box>
          );
        },
      },
      {
        id: 'comprobantes',
        header: 'Comprobantes',
        size: 130,
        enableSorting: false,
        accessorFn: (row) => (row.esSeparadorHoy ? 0 : comprobantesPorVencimiento[row.id || '']?.length || 0),
        Cell: ({ row }) => {
          const original = row.original;
          if (original.esSeparadorHoy) return null;
          const comprobantes = original.id ? comprobantesPorVencimiento[original.id] || [] : [];
          if (!comprobantes.length) return <Box component="span" sx={{ color: 'var(--text-tertiary)' }}>—</Box>;
          return (
            <Button
              size="small"
              variant="text"
              aria-label={`Ver comprobantes (${comprobantes.length})`}
              onClick={(evento) => {
                setComprobantesAbiertos(comprobantes);
                setPopoverVencimiento(original);
                setAnclaComprobantes(evento.currentTarget);
              }}
              sx={{
                minWidth: 0,
                px: 0.75,
                height: 24,
                gap: 0.5,
                fontFamily: 'var(--font-mono)',
                fontSize: 12.5,
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-soft)',
                borderRadius: '6px',
                '&:hover': { backgroundColor: 'var(--bg-row-hover)' },
              }}
            >
              <AttachFileOutlinedIcon sx={{ fontSize: 14 }} />
              {comprobantes.length}
            </Button>
          );
        },
      },
      {
        id: 'acciones',
        header: '',
        size: 112,
        enableSorting: false,
        accessorFn: () => '',
        Cell: ({ row }) => {
          const original = row.original;
          if (original.esSeparadorHoy) return null;
          return (
            <Box className="row-actions" sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
              <Tooltip title="Editar">
                <IconButton size="small" aria-label="Editar" onClick={() => onEdit(original)} sx={{ color: 'var(--text-secondary)' }}>
                  <EditOutlinedIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
              <Tooltip title="Copiar al mes siguiente">
                <span>
                  <IconButton
                    size="small"
                    aria-label="Copiar al mes siguiente"
                    onClick={() => (onCopyNextMonth ? onCopyNextMonth(original) : onCopy(original.id ? [original.id] : []))}
                    sx={{ color: 'var(--text-secondary)' }}
                  >
                    <ContentCopyOutlinedIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="Eliminar">
                <IconButton size="small" aria-label="Eliminar" onClick={() => original.id && onDelete(original.id)} sx={{ color: 'var(--danger)' }}>
                  <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
            </Box>
          );
        },
      },
    ],
    [comprobantesPorVencimiento, onCopy, onCopyNextMonth, onDelete, onEdit],
  );

  const table = useMaterialReactTable({
    ...mrtTableProps({ surface: MRT_SURFACE_PAGE }),
    columns,
    data: filas,
    getRowId: (row) => row.id || '__sin-id__',
    enableRowSelection: (row) => !row.original.esSeparadorHoy,
    enableSelectAll: true,
    state: { rowSelection: rowSelectionActiva, isLoading: Boolean(isLoading) },
    onRowSelectionChange: setRowSelection,
    enableSorting: true,
    enablePagination: true,
    enableGlobalFilter: false,
    enableColumnPinning: true,
    enableHiding: false,
    enableToolbarInternalActions: false,
    layoutMode: 'grid',
    muiTableContainerProps: {
      sx: { flex: 1, minHeight: 0, maxHeight: '100%', overflow: 'auto' },
    },
    initialState: {
      pagination: { pageIndex: 0, pageSize: 50 },
      density: 'compact',
      sorting: [{ id: 'fecha', desc: false }],
      columnPinning: { right: ['acciones'] },
    },
    muiTableHeadCellProps: ({ column }) =>
      column.id === 'acciones'
        ? { sx: { backgroundColor: 'var(--bg-page)', boxShadow: '-8px 0 10px -8px rgba(0, 0, 0, 0.75)', opacity: 1 } }
        : {},
    muiTableBodyRowProps: ({ row }) => ({
      className: row.original.esSeparadorHoy ? 'mrt-group-row' : undefined,
    }),
    muiTableBodyCellProps: ({ cell, row }) => {
      if (row.original.esSeparadorHoy) {
        if (cell.column.id === 'mrt-row-select') return {};
        if (cell.column.id === 'estado') {
          return { colSpan: 8, sx: { boxShadow: 'inset 0 1px 0 var(--accent)' } };
        }
        return { sx: { display: 'none' } };
      }
      if (cell.column.id === 'acciones') {
        return {
          sx: {
            backgroundColor: 'inherit',
            boxShadow: '-8px 0 10px -8px rgba(0, 0, 0, 0.75)',
            opacity: 1,
            '&:before': { display: 'none' },
          },
        };
      }
      return {};
    },
    muiPaginationProps: {
      rowsPerPageOptions: [50, 100, 200],
      sx: {
        color: 'var(--text-secondary)',
        fontFamily: 'var(--font-body)',
        '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': {
          fontSize: 12,
          fontFamily: 'var(--font-body)',
          color: 'var(--text-secondary)',
          mb: 0,
        },
        '& .MuiTablePagination-select': {
          fontSize: 12,
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-primary)',
        },
        '& .MuiInputBase-root': {
          fontSize: 12,
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-primary)',
        },
      },
    },
    muiSkeletonProps: { animation: 'pulse', height: 28 },
    positionToolbarAlertBanner: 'none',
    renderTopToolbarCustomActions: () => (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, width: '100%', flexWrap: 'wrap', py: 0.25 }}>
        {idsSeleccionados.length > 0 ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mr: 0.5 }}>
            <Box sx={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              <Box component="b" sx={{ color: 'var(--text-primary)', fontWeight: 600 }}>{idsSeleccionados.length}</Box> seleccionados ·{' '}
              <Box component="span" sx={{ fontFamily: 'var(--font-mono)' }}>{formatARS(sumaSeleccion)}</Box>
            </Box>
            <Button
              size="small"
              variant="text"
              startIcon={<ContentCopyOutlinedIcon sx={{ fontSize: 15 }} />}
              onClick={() => onCopy(idsSeleccionados)}
              sx={{ fontSize: 12, color: 'var(--text-secondary)', textTransform: 'none' }}
            >
              Copiar
            </Button>
            <Button
              size="small"
              variant="text"
              color="inherit"
              startIcon={<DeleteOutlineIcon sx={{ fontSize: 15 }} />}
              onClick={handleEliminarSeleccion}
              sx={{ fontSize: 12, color: 'var(--danger)', textTransform: 'none' }}
            >
              Eliminar
            </Button>
          </Box>
        ) : null}
        <Box sx={{ width: '1px', height: 20, backgroundColor: 'var(--border-soft)' }} />
        <Box sx={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
          <Box component="span" sx={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{vencimientos.length}</Box> vencimientos
        </Box>
        <Box sx={{ width: '1px', height: 20, backgroundColor: 'var(--border-soft)' }} />
        <Button
          size="small"
          variant="text"
          startIcon={<AddOutlinedIcon sx={{ fontSize: 15 }} />}
          onClick={onAdd}
          sx={{ fontSize: 12, color: 'var(--text-secondary)', textTransform: 'none' }}
        >
          Agregar vencimiento
        </Button>
        <Box sx={{ flex: 1 }} />
        <Box sx={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
          Suma parcial{' '}
          <Box component="span" sx={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{formatARS(sumaSeleccion)}</Box>
        </Box>
      </Box>
    ),
    renderBottomToolbarCustomActions: () => (
      <Box sx={{ fontSize: 12, color: 'var(--text-tertiary)', py: 0.5 }}>
        <Box component="span" sx={{ color: 'var(--success)' }}>{conteos.pagados} pagados</Box>
        {' · '}
        <Box component="span">{conteos.pendientes} pendientes</Box>
        {' · '}
        <Box component="span" sx={{ color: conteos.vencidos ? 'var(--danger)' : undefined }}>
          {conteos.vencidos} vencidos
        </Box>
      </Box>
    ),
    renderEmptyRowsFallback: () => (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, py: 6, px: 2, textAlign: 'center' }}>
        <Box sx={{ fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--text-primary)' }}>
          No hay vencimientos entre {fechaDesde ? formatDate(fechaDesde, false, { timeZone: 'UTC' }) : 'las fechas'} y{' '}
          {fechaHasta ? formatDate(fechaHasta, false, { timeZone: 'UTC' }) : 'las fechas'}
        </Box>
        <Button size="small" variant="outlined" startIcon={<ContentCopyOutlinedIcon sx={{ fontSize: 15 }} />} onClick={onCopiarDelMesAnterior ?? (() => onCopy([]))} sx={{ textTransform: 'none', borderColor: 'var(--border-soft)', color: 'var(--text-secondary)' }}>
          Copiar del mes anterior
        </Button>
      </Box>
    ),
  });

  return (
    <Box
      sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        minHeight: 0,
        maxWidth: '100%',
        overflow: 'hidden',
        '& .MuiPaper-root': { maxWidth: '100%', minHeight: 0 },
      }}
    >
      <ComprobantesPopover
        anchorEl={anclaComprobantes}
        comprobantes={comprobantesAbiertos}
        descargando={descargando}
        onClose={() => { setAnclaComprobantes(null); setPopoverVencimiento(null); }}
        onDescargar={handleDescargarComprobante}
        onGestionar={popoverVencimiento ? () => onEdit(popoverVencimiento) : undefined}
        subcategoria={popoverVencimiento ? partesDescripcion(popoverVencimiento.subcategoria.descripcion)[1] : undefined}
      />
      <MaterialReactTable table={table} />
    </Box>
  );
};
