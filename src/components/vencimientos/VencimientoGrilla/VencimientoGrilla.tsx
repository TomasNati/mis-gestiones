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
import { styles } from './VencimientoGrilla.styles';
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
  if (icon === 'check') return <CheckCircleOutlineIcon sx={styles.estadoIcon} />;
  if (icon === 'alert-circle') return <ErrorOutlineIcon sx={styles.estadoIcon} />;
  if (icon === 'clock') return <ScheduleOutlinedIcon sx={styles.estadoIcon} />;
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
              <Box sx={styles.hoyMeta}>
                <Box component="span" sx={styles.hoyLabel}>
                  Hoy
                </Box>
                <Box component="span" sx={styles.hoyText}>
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
            <Box sx={styles.vencimientoWrap}>
              <Box sx={styles.vencimientoLinea}>
                {categoria ? <Box component="span" sx={styles.vencimientoCategoria}>{categoria} ·</Box> : null}
                <Box component="span" sx={styles.vencimientoSubcategoria}>{subcategoria}</Box>
              </Box>
              {original.comentarios ? (
                <Box sx={styles.vencimientoComentarios}>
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
            <Box sx={styles.fechaWrap}>
              {!original.fechaConfirmada ? (
                <Box component="span" title="Fecha sin confirmar" sx={styles.fechaSinConfirmar}>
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
            <Box component="span" sx={styles.montoWrap}>
              <Box component="span" sx={styles.montoCurrency}>$</Box>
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
          return original.esAnual ? <Pill variant="accent" outline>Anual</Pill> : <Box component="span" sx={styles.anualVacio}>—</Box>;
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
          if (!original.pago) return <Box component="span" sx={styles.anualVacio}>—</Box>;
          const diferencia = original.monto !== original.pago.monto;
          return (
            <Box sx={styles.pagoWrap}>
              <Box component="span" sx={styles.pagoFecha}>
                {formatDate(original.pago.fecha, false, { timeZone: 'UTC' })}
              </Box>
              {diferencia ? (
                <Box component="span" sx={styles.pagoDiferencia}>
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
          if (!comprobantes.length) return <Box component="span" sx={styles.comprobantesVacio}>—</Box>;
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
              sx={styles.comprobantesBtn}
            >
              <AttachFileOutlinedIcon sx={styles.comprobantesIcon} />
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
            <Box className="row-actions" sx={styles.accionesWrap}>
              <Tooltip title="Editar">
                <IconButton size="small" aria-label="Editar" onClick={() => onEdit(original)} sx={styles.actionBtn}>
                  <EditOutlinedIcon sx={styles.accionIcon} />
                </IconButton>
              </Tooltip>
              <Tooltip title="Copiar al mes siguiente">
                <span>
                  <IconButton
                    size="small"
                    aria-label="Copiar al mes siguiente"
                    onClick={() => (onCopyNextMonth ? onCopyNextMonth(original) : onCopy(original.id ? [original.id] : []))}
                    sx={styles.actionBtn}
                  >
                    <ContentCopyOutlinedIcon sx={styles.accionIcon} />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="Eliminar">
                <IconButton size="small" aria-label="Eliminar" onClick={() => original.id && onDelete(original.id)} sx={styles.actionBtnDanger}>
                  <DeleteOutlineIcon sx={styles.accionIcon} />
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
      sx: styles.tableContainer,
    },
    initialState: {
      pagination: { pageIndex: 0, pageSize: 50 },
      density: 'compact',
      sorting: [{ id: 'fecha', desc: false }],
      columnPinning: { right: ['acciones'] },
    },
    muiTableHeadCellProps: ({ column }) =>
      column.id === 'acciones'
        ? { sx: styles.pinnedHeadCell }
        : {},
    muiTableBodyRowProps: ({ row }) => ({
      className: row.original.esSeparadorHoy ? 'mrt-group-row' : undefined,
    }),
    muiTableBodyCellProps: ({ cell, row }) => {
      if (row.original.esSeparadorHoy) {
        if (cell.column.id === 'mrt-row-select') return {};
        if (cell.column.id === 'estado') {
          return { colSpan: 8, sx: styles.hoySeparatorCell };
        }
        return { sx: styles.hiddenCell };
      }
      if (cell.column.id === 'acciones') {
        return { sx: styles.pinnedBodyCell };
      }
      return {};
    },
    paginationDisplayMode: 'pages',
    muiBottomToolbarProps: {
      sx: styles.bottomToolbar,
    },
    muiPaginationProps: {
      rowsPerPageOptions: [50, 100, 200],
      showFirstButton: false,
      showLastButton: false,
      shape: 'rounded',
      SelectProps: {
        sx: styles.pageSizeSelect,
        MenuProps: {
          disableScrollLock: true,
        },
      },
    },
    muiSkeletonProps: { animation: 'pulse', height: 28 },
    positionToolbarAlertBanner: 'none',
    renderTopToolbarCustomActions: () => (
      <Box sx={styles.toolbar}>
        {idsSeleccionados.length > 0 ? (
          <Box sx={styles.toolbarSelection}>
            <Box sx={styles.toolbarSelectionText}>
              <Box component="b" sx={styles.toolbarSelectionCount}>{idsSeleccionados.length}</Box> seleccionados ·{' '}
              <Box component="span" sx={styles.toolbarSelectionSum}>{formatARS(sumaSeleccion)}</Box>
            </Box>
            <Button
              size="small"
              variant="text"
              startIcon={<ContentCopyOutlinedIcon sx={styles.toolbarStartIcon} />}
              onClick={() => onCopy(idsSeleccionados)}
              sx={styles.toolbarBtn}
            >
              Copiar
            </Button>
            <Button
              size="small"
              variant="text"
              color="inherit"
              startIcon={<DeleteOutlineIcon sx={styles.toolbarStartIcon} />}
              onClick={handleEliminarSeleccion}
              sx={styles.toolbarBtnDanger}
            >
              Eliminar
            </Button>
          </Box>
        ) : null}
        <Box sx={styles.divider} />
        <Box sx={styles.summary}>
          <Box component="span" sx={styles.summaryMono}>{vencimientos.length}</Box> vencimientos
        </Box>
        <Box sx={styles.divider} />
        <Button
          size="small"
          variant="text"
          startIcon={<AddOutlinedIcon sx={styles.toolbarStartIcon} />}
          onClick={onAdd}
          sx={styles.toolbarBtn}
        >
          Agregar vencimiento
        </Button>
        <Box sx={styles.spacer} />
        <Box sx={styles.summary}>
          Suma parcial{' '}
          <Box component="span" sx={styles.summaryMono}>{formatARS(sumaSeleccion)}</Box>
        </Box>
      </Box>
    ),
    renderBottomToolbarCustomActions: () => (
      <Box sx={styles.bottomSummary}>
        <Box component="span" sx={styles.bottomCountSuccess}>{conteos.pagados} pagados</Box>
        {' · '}
        <Box component="span">{conteos.pendientes} pendientes</Box>
        {' · '}
        <Box component="span" sx={conteos.vencidos ? styles.bottomCountDanger : undefined}>
          {conteos.vencidos} vencidos
        </Box>
      </Box>
    ),
    renderEmptyRowsFallback: () => (
      <Box sx={styles.emptyWrap}>
        <Box sx={styles.emptyTitle}>
          No hay vencimientos entre {fechaDesde ? formatDate(fechaDesde, false, { timeZone: 'UTC' }) : 'las fechas'} y{' '}
          {fechaHasta ? formatDate(fechaHasta, false, { timeZone: 'UTC' }) : 'las fechas'}
        </Box>
        <Button size="small" variant="outlined" startIcon={<ContentCopyOutlinedIcon sx={styles.toolbarStartIcon} />} onClick={onCopiarDelMesAnterior ?? (() => onCopy([]))} sx={styles.emptyActionBtn}>
          Copiar del mes anterior
        </Button>
      </Box>
    ),
  });

  return (
    <Box sx={styles.container}>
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
