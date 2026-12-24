import {
  CategoriaUIMovimiento,
  MovimientoGastoGrilla,
  ResultadoAPI,
  GrupoMovimiento,
  TipoDeMovimientoGasto,
  months,
} from '@/lib/definitions';
import { mapearSubcategoriasATiposDeConceptoExcel, transformNumberToCurrenty } from '@/lib/helpers';
import {
  MaterialReactTable,
  useMaterialReactTable,
  MRT_ExpandButton,
  MRT_TopToolbar,
  type MRT_ColumnDef,
  type MRT_ExpandedState,
  type MRT_GroupingState,
  type MRT_Row,
} from 'material-react-table';
import { MRT_SURFACE_PAGE, mrtTableProps } from '@/components/ui/table/mrtTable';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import LibraryAddIcon from '@mui/icons-material/LibraryAdd';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import FilterListIcon from '@mui/icons-material/FilterList';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import LocalAtmIcon from '@mui/icons-material/LocalAtm';
import KeyboardDoubleArrowDownIcon from '@mui/icons-material/KeyboardDoubleArrowDown';
import KeyboardDoubleArrowUpIcon from '@mui/icons-material/KeyboardDoubleArrowUp';
import { eliminarMovimientos } from '@/lib/orm/actions';
import { obtenerCategoriasDeMovimientos } from '@/lib/orm/data';
import { EntidadNombre } from '@/components/comun/EntidadNombre';
import { TextWithCopy } from '@/components/comun/TextWithCopy';
import { GrupoModal } from '../editores/GrupoModal/GrupoModal';
import { FilaMovimientoPanel } from './FilaMovimientoPanel';
import { styles } from './MovimientosDelMesGrillaMRT.styles';
import { MovimientoFila } from './MovimientosDelMesGrillaMRT.types';

interface MovimientosDelMesGrillaMRTProps {
  movimientos: MovimientoGastoGrilla[];
  mes: number;
  anio: number;
  totalMensualEstimado: number;
  isLoading?: boolean;
  onMovimientoActualizado: (movimiento: MovimientoGastoGrilla) => Promise<MovimientoGastoGrilla>;
  onMovimientosEliminados: (resultado: ResultadoAPI) => void;
  onRefrescarMovimientos: () => void;
  onCrearGrupoMovimientos: (grupoMovimiento: GrupoMovimiento) => void;
}

const diasDeLaSemana = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const tipoDePagoLabels: Record<TipoDeMovimientoGasto, string> = {
  [TipoDeMovimientoGasto.Efectivo]: 'Efectivo',
  [TipoDeMovimientoGasto.Debito]: 'Débito',
  [TipoDeMovimientoGasto.Credito]: 'Crédito',
};

const TipoDePagoCell = ({ tipoDePago }: { tipoDePago: TipoDeMovimientoGasto }) => {
  const Icono =
    tipoDePago === TipoDeMovimientoGasto.Efectivo
      ? LocalAtmIcon
      : tipoDePago === TipoDeMovimientoGasto.Debito
        ? AccountBalanceIcon
        : CreditCardIcon;
  return (
    <Box sx={styles.paytype}>
      <Icono sx={styles.paytypeIcon} />
      {tipoDePagoLabels[tipoDePago] ?? ''}
    </Box>
  );
};

const expandirDias = (movimientos: MovimientoGastoGrilla[]): Record<string, boolean> => {
  const dias = movimientos
    .map((m) => new Date(m.fecha).getUTCDate())
    .filter((dia, index, arr) => arr.indexOf(dia) === index);
  return Object.fromEntries(dias.map((dia) => [`dia:${dia}`, true] as [string, boolean]));
};

const filtrarMovimientos = (movimientos: MovimientoFila[], filtro: string, incluirCredito: boolean) => {
  const texto = filtro.trim().toLowerCase();
  return movimientos.filter((m) => {
    if (!incluirCredito && m.tipoDeGasto === TipoDeMovimientoGasto.Credito) {
      return false;
    }
    if (!texto) {
      return true;
    }
    const [concepto] = mapearSubcategoriasATiposDeConceptoExcel(m.concepto?.subcategoriaId);
    const campos = [
      concepto || m.concepto?.nombre || '',
      m.categoria?.nombre || '',
      m.comentarios || '',
      m.monto?.toString() || '',
      transformNumberToCurrenty(m.monto || 0, 0),
    ];
    return campos.some((campo) => (campo ?? '').toLowerCase().includes(texto));
  });
};

const MovimientosDelMesGrillaMRT = ({
  movimientos,
  mes,
  anio,
  isLoading = false,
  onMovimientoActualizado,
  onMovimientosEliminados,
  onRefrescarMovimientos,
  onCrearGrupoMovimientos,
}: MovimientosDelMesGrillaMRTProps) => {
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [grouping] = useState<MRT_GroupingState>(['dia']);
  const [expanded, setExpanded] = useState<MRT_ExpandedState>(() => expandirDias(movimientos));
  const [openAgregarGrupo, setOpenAgregarGrupo] = useState(false);
  const [categoriasMovimiento, setCategoriasMovimiento] = useState<CategoriaUIMovimiento[]>([]);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [filasNuevas, setFilasNuevas] = useState<MovimientoFila[]>([]);
  const [filtro, setFiltro] = useState('');
  const [incluirCredito, setIncluirCredito] = useState(false);
  const [filas, setFilas] = useState<MovimientoFila[]>(() =>
    movimientos.map((m) => ({ ...m, dia: new Date(m.fecha).getUTCDate() })),
  );
  const [prevMovimientos, setPrevMovimientos] = useState<MovimientoGastoGrilla[]>(movimientos);
  const contadorFilaNueva = useRef(0);

  if (movimientos !== prevMovimientos) {
    setPrevMovimientos(movimientos);
    setFilas(movimientos.map((m) => ({ ...m, dia: new Date(m.fecha).getUTCDate() })));
    setExpanded(expandirDias(movimientos));
    setEditandoId(null);
    setFilasNuevas([]);
  }

  useEffect(() => {
    const fetchConceptos = async () => {
      const categorias = await obtenerCategoriasDeMovimientos();
      categorias.sort((a, b) => a.categoriaNombre.localeCompare(b.categoriaNombre));
      setCategoriasMovimiento(categorias);
    };
    fetchConceptos();
  }, []);

  const data = useMemo<MovimientoFila[]>(
    () =>
      filtrarMovimientos(
        filas
          .map((m) => ({
            ...m,
            dia: new Date(m.fecha).getUTCDate(),
          }))
          .sort((a, b) => b.dia - a.dia),
        filtro,
        incluirCredito,
      ),
    [filas, filtro, incluirCredito],
  );

  const expandirTodosLosDias = () => {
    setExpanded((prev) => ({
      ...(typeof prev === 'boolean' ? {} : prev),
      ...expandirDias(filas),
    }));
  };

  const monthName = months[mes] || '';
  const diasEnGrilla = useMemo(() => new Set(data.map((m) => m.dia)).size, [data]);

  const abrirPanel = useCallback((row: MRT_Row<MovimientoFila>) => {
    setExpanded((prev) => {
      const next = typeof prev === 'boolean' ? {} : { ...prev };
      next[row.id] = true;
      return next;
    });
    setEditandoId(row.id);
  }, []);

  const cerrarPanel = useCallback((id: string) => {
    setEditandoId((prev) => (prev === id ? null : prev));
    setExpanded((prev) => {
      if (typeof prev === 'boolean') {
        return prev;
      }
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setFilasNuevas((prev) => prev.filter((fila) => fila.id !== id));
  }, []);

  const cerrarTodosLosPaneles = () => {
    const ids = [...filasNuevas.map((fila) => fila.id), ...(editandoId ? [editandoId] : [])];
    ids.forEach(cerrarPanel);
  };

  const eliminarFila = useCallback(
    async (movimiento: MovimientoGastoGrilla) => {
      const resultado = await eliminarMovimientos([movimiento.id]);
      if (resultado.exitoso) {
        setRowSelection((prev) => {
          const next = { ...prev };
          delete next[movimiento.id];
          return next;
        });
        onRefrescarMovimientos();
      }
      onMovimientosEliminados(resultado);
    },
    [onRefrescarMovimientos, onMovimientosEliminados],
  );

  const handleEliminarMovimientos = async () => {
    const movimientosAEliminar = Object.keys(rowSelection).filter((id) => !id.startsWith('dia:'));
    if (movimientosAEliminar.length === 0) {
      return;
    }
    const resultadoEliminacion = await eliminarMovimientos(movimientosAEliminar);
    if (resultadoEliminacion.exitoso) {
      setRowSelection({});
      onRefrescarMovimientos();
    }
    onMovimientosEliminados(resultadoEliminacion);
  };

  const handleGuardar = async (nuevoMovimiento: MovimientoGastoGrilla) => {
    const esNuevo = !!nuevoMovimiento.isNew;
    const idPrevio = nuevoMovimiento.id;
    const movimientoGuardado = await onMovimientoActualizado(nuevoMovimiento);
    const filaGuardada = {
      ...movimientoGuardado,
      isNew: false,
      dia: new Date(movimientoGuardado.fecha).getUTCDate(),
    } as MovimientoFila;
    setFilas((prev) =>
      esNuevo ? [...prev, filaGuardada] : prev.map((fila) => (fila.id === filaGuardada.id ? filaGuardada : fila)),
    );
    setExpanded((prev) => {
      const next = typeof prev === 'boolean' ? {} : { ...prev };
      next[`dia:${filaGuardada.dia}`] = true;
      return next;
    });
    cerrarPanel(idPrevio);
  };

  const handleAgregar = () => {
    const hoy = new Date();
    const diaNuevo = hoy.getFullYear() === anio && hoy.getMonth() === mes ? hoy.getDate() : 1;
    contadorFilaNueva.current += 1;
    const idTemporal = `nuevo-${Date.now()}-${contadorFilaNueva.current}`;
    const filaNueva = {
      id: idTemporal,
      isNew: true,
      fecha: new Date(anio, mes, diaNuevo),
      dia: diaNuevo,
      categoria: { nombre: '', active: true },
      concepto: {
        id: '',
        nombre: '',
        active: true,
        categoriaNombre: '',
        categoriaActive: true,
        categoriaId: '',
        subcategoriaId: '',
      },
      tipoDeGasto: TipoDeMovimientoGasto.Efectivo,
      monto: 0,
      comentarios: '',
    } as MovimientoFila;
    setFilasNuevas((prev) => [filaNueva, ...prev]);
    setExpanded((prev) => {
      const next = typeof prev === 'boolean' ? {} : { ...prev };
      next[`dia:${diaNuevo}`] = true;
      return next;
    });
  };

  const columns = useMemo<MRT_ColumnDef<MovimientoFila>[]>(
    () => [
      {
        accessorKey: 'dia',
        id: 'dia',
        header: 'Día',
      },
      {
        accessorKey: 'tipoDeGasto',
        header: 'Tipo de pago',
        size: 130,
        Cell: ({ cell }) => <TipoDePagoCell tipoDePago={cell.getValue() as TipoDeMovimientoGasto} />,
      },
      {
        accessorFn: (row) => row.categoria?.nombre || '-',
        id: 'categoria',
        header: 'Categoría',
        size: 130,
        Cell: ({ row }) => (
          <Box sx={{ color: 'var(--text-secondary)' }}>
            <EntidadNombre nombre={row.original.categoria?.nombre} active={row.original.categoria?.active} />
          </Box>
        ),
      },
      {
        accessorFn: (row) => {
          const [concepto] = mapearSubcategoriasATiposDeConceptoExcel(row.concepto?.subcategoriaId);
          return concepto || row.concepto?.nombre || '-';
        },
        id: 'concepto',
        header: 'Concepto',
        size: 300,
        grow: true,
        Cell: ({ row }) => (
          <Box>
            <EntidadNombre nombre={row.original.concepto?.nombre} active={row.original.concepto?.active} />
            {row.original.comentarios ? (
              <TextWithCopy
                displayText={row.original.comentarios}
                copyButtonAlignment="right"
                displaySx={styles.conceptoSecundario}
              />
            ) : null}
          </Box>
        ),
      },
      {
        accessorFn: (row) => transformNumberToCurrenty(row.monto, 0) || '',
        id: 'monto',
        header: 'Monto',
        size: 140,
        grow: false,
        muiTableHeadCellProps: { align: 'right' },
        Cell: ({ row, cell }) => (
          <TextWithCopy
            displayText={cell.getValue<string>()}
            copyText={row.original.monto?.toString()}
            copyButtonAlignment="right"
            displaySx={styles.monto}
          />
        ),
        aggregationFn: 'sum',
        AggregatedCell: ({ row }) => {
          const groupedRows = row.subRows?.filter((r) => !r.getIsGrouped?.()) || [];
          const sum = groupedRows.reduce((acc, r) => acc + (r.original?.monto || 0), 0);
          return (
            <Box sx={styles.subtotal}>
              subtotal <b>$ {transformNumberToCurrenty(sum, 0)}</b>
            </Box>
          );
        },
      },
      {
        columnDefType: 'display',
        id: 'acciones',
        header: '',
        size: 90,
        grow: false,
        enableHiding: false,
        Cell: ({ row }) => (
          <Box className="row-actions" sx={styles.rowActions}>
            <Tooltip title="Editar">
              <IconButton size="small" aria-label="Editar" sx={styles.actionButton} onClick={() => abrirPanel(row)}>
                <EditIcon sx={{ fontSize: 15 }} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Eliminar">
              <IconButton
                size="small"
                aria-label="Eliminar"
                sx={{ ...styles.actionButton, '&:hover': { color: 'var(--danger)' } }}
                onClick={() => eliminarFila(row.original)}
              >
                <DeleteIcon sx={{ fontSize: 15 }} />
              </IconButton>
            </Tooltip>
          </Box>
        ),
      },
    ],
    [abrirPanel, eliminarFila],
  );

  const table = useMaterialReactTable<MovimientoFila>({
    ...mrtTableProps({ surface: MRT_SURFACE_PAGE }),
    columns,
    data,
    enablePagination: false,
    enableSorting: false,
    enableFilters: false,
    enableColumnActions: false,
    enableColumnFilters: false,
    enableToolbarInternalActions: false,
    enableGrouping: true,
    groupedColumnMode: 'remove',
    positionToolbarAlertBanner: 'none',
    renderTopToolbar: ({ table: tableInstance }) => (
      <>
        <MRT_TopToolbar table={tableInstance} />
        {filasNuevas.length > 0 && (
          <Box sx={styles.panelesAgregar}>
            {filasNuevas.map((filaNueva) => (
              <FilaMovimientoPanel
                key={filaNueva.id}
                fila={filaNueva}
                categoriasMovimiento={categoriasMovimiento}
                anio={anio}
                mes={mes}
                onGuardar={handleGuardar}
                onCancelar={() => cerrarPanel(filaNueva.id)}
              />
            ))}
          </Box>
        )}
      </>
    ),
    renderTopToolbarCustomActions: ({ table: tableInstance }) => {
      const selectedIds = Object.keys(rowSelection).filter((id) => !id.startsWith('dia:'));
      const sumaParcial = data
        .filter((m) => selectedIds.includes(m.id))
        .reduce((acc, m) => acc + (m.monto || 0), 0);
      const expDias = typeof expanded === 'boolean' ? {} : expanded;
      const groupIds = tableInstance
        .getRowModel()
        .rows.filter((row) => row.getIsGrouped())
        .map((row) => row.id);
      const hayDiasColapsados = groupIds.some((id) => !expDias[id]);

      const handleExportCSV = () => {
        const filasExportar = selectedIds.length > 0 ? data.filter((m) => selectedIds.includes(m.id)) : data;
        const header = ['Categoría', 'Concepto', 'Tipo de pago', 'Monto', 'Detalle'];
        const rows = filasExportar
          .filter((row) => !row.isNew)
          .map((row) => {
            const [concepto] = mapearSubcategoriasATiposDeConceptoExcel(row.concepto?.subcategoriaId);
            return [
              row.categoria?.nombre || '',
              concepto || row.concepto?.nombre || '',
              row.tipoDeGasto || '',
              row.monto?.toString() || '',
              row.comentarios || '',
            ];
          });
        const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `movimientos-${monthName}-${anio}.csv`);
        link.click();
        URL.revokeObjectURL(url);
      };

      const toggleExpandirDias = () => {
        setExpanded((prev) => {
          const next = typeof prev === 'boolean' ? {} : { ...prev };
          if (hayDiasColapsados) {
            groupIds.forEach((id) => {
              next[id] = true;
            });
          } else {
            if (editandoId) {
              delete next[editandoId];
            }
            groupIds.forEach((id) => {
              delete next[id];
            });
          }
          return next;
        });
        if (!hayDiasColapsados && editandoId) {
          setEditandoId(null);
        }
      };

      return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', width: '100%' }}>
          <GrupoModal
            open={openAgregarGrupo}
            onClose={() => setOpenAgregarGrupo(false)}
            anio={anio}
            mes={mes}
            categoriasMovimiento={categoriasMovimiento}
            onGuardar={onCrearGrupoMovimientos}
          />
          <Button size="small" variant="contained" onClick={handleAgregar} startIcon={<AddIcon sx={{ fontSize: 16 }} />}>
            Agregar
          </Button>
          <Button
            size="small"
            variant="outlined"
            onClick={() => setOpenAgregarGrupo(true)}
            startIcon={<LibraryAddIcon sx={{ fontSize: 16 }} />}
          >
            Agregar grupo
          </Button>

          {selectedIds.length > 0 && (
            <Box sx={styles.bulkActions}>
              <Box component="span" sx={styles.bulkText}>
                <b>{selectedIds.length}</b> seleccionados ·{' '}
                <span className="num">$ {transformNumberToCurrenty(sumaParcial, 0)}</span>
              </Box>
              <Button size="small" onClick={handleExportCSV} startIcon={<FileDownloadIcon sx={{ fontSize: 15 }} />} sx={styles.bulkButton}>
                Exportar
              </Button>
              <Button
                size="small"
                onClick={handleEliminarMovimientos}
                startIcon={<DeleteIcon sx={{ fontSize: 15 }} />}
                sx={{ ...styles.bulkButton, color: 'var(--danger)', '&:hover': { backgroundColor: 'var(--danger-soft)' } }}
              >
                Eliminar
              </Button>
            </Box>
          )}

          <Box sx={styles.divider} />

          <Tooltip title={hayDiasColapsados ? 'Expandir todos los días' : 'Contraer todos los días'}>
            <IconButton size="small" aria-label="Expandir o contraer días" onClick={toggleExpandirDias}>
              {hayDiasColapsados ? (
                <KeyboardDoubleArrowDownIcon sx={{ fontSize: 18 }} />
              ) : (
                <KeyboardDoubleArrowUpIcon sx={{ fontSize: 18 }} />
              )}
            </IconButton>
          </Tooltip>

          <TextField
            size="small"
            value={filtro}
            onChange={(event) => {
              setFiltro(event.target.value);
              expandirTodosLosDias();
            }}
            placeholder="Filtrar en el mes… (concepto, monto, comentario)"
            sx={styles.filterInput}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <FilterListIcon sx={{ fontSize: 15, color: 'var(--text-tertiary)' }} />
                  </InputAdornment>
                ),
              },
            }}
          />

          <Tooltip title="Por defecto los movimientos a crédito no se muestran para no duplicar el gasto">
            <Button
              size="small"
              variant="text"
              onClick={() => {
                setIncluirCredito((v) => !v);
                expandirTodosLosDias();
              }}
              sx={{
                height: 'var(--control-h-sm)',
                fontSize: '12px',
                color: incluirCredito ? 'var(--accent)' : 'var(--text-tertiary)',
                backgroundColor: incluirCredito ? 'var(--accent-soft)' : 'transparent',
              }}
            >
              Crédito
            </Button>
          </Tooltip>

          <Box sx={styles.spacer} />
          <Box component="span" sx={styles.summary}>
            {data.length} movimientos · {diasEnGrilla} días
          </Box>
        </Box>
      );
    },
    enableExpanding: true,
    enableExpandAll: false,
    onExpandedChange: setExpanded,
    renderDetailPanel: ({ row }) => {
      if (editandoId !== row.id) {
        return null;
      }
      return (
        <FilaMovimientoPanel
          fila={row.original}
          categoriasMovimiento={categoriasMovimiento}
          anio={anio}
          mes={mes}
          onGuardar={handleGuardar}
          onCancelar={() => cerrarPanel(row.id)}
        />
      );
    },
    displayColumnDefOptions: {
      'mrt-row-select': { size: 36 },
      'mrt-row-expand': { size: 28, header: '', Cell: () => null },
    },
    getRowId: (row) => row.id,
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    initialState: {
      density: 'compact',
      columnOrder: [
        'mrt-row-select',
        'mrt-row-expand',
        'tipoDeGasto',
        'categoria',
        'concepto',
        'monto',
        'acciones',
        'dia',
      ],
      columnVisibility: { dia: false },
    },
    state: {
      rowSelection,
      grouping,
      expanded,
      isLoading,
    },
    onGroupingChange: () => {},
    muiDetailPanelProps: { sx: { p: 0 } },
    muiTableProps: { sx: styles.tableProps },
    muiTablePaperProps: {
      sx: styles.tablePaper,
      onKeyDown: (event) => {
        if (event.key === 'Escape') {
          cerrarTodosLosPaneles();
        }
      },
    },
    muiTableContainerProps: { sx: styles.tableContainer },
    muiCircularProgressProps: {
      color: 'primary',
      thickness: 5,
      size: 55,
    },
    muiSkeletonProps: {
      animation: 'pulse',
      height: 28,
      sx: styles.skeleton,
    },
    muiTableBodyProps: { sx: styles.tableBody },
    muiTableBodyRowProps: ({ row, isDetailPanel }) => {
      if (isDetailPanel) {
        return {};
      }
      if (row.getIsGrouped()) {
        return {
          className: 'mrt-group-row',
          onClick: () => row.toggleExpanded(),
        };
      }
      return {
        onDoubleClick: (event) => {
          if ((event.target as HTMLElement).closest('button, input, select, textarea, a')) {
            return;
          }
          abrirPanel(row);
        },
        sx: styles.tableBodyRow,
      };
    },
    muiTableBodyCellProps: ({ row, column, table: tableInstance }) => {
      if (!row.getIsGrouped()) {
        return {};
      }
      if (column.id === 'mrt-row-expand') {
        const dia = Number(row.groupingValue);
        const nombreDia = diasDeLaSemana[new Date(Date.UTC(anio, mes, dia)).getUTCDay()] ?? '';
        return {
          colSpan: 4,
          sx: styles.groupInfoCell,
          children: (
            <Box sx={styles.groupCell}>
              <MRT_ExpandButton row={row} table={tableInstance} />
              <Box component="span" sx={styles.groupDay}>
                {String(row.groupingValue)}
              </Box>
              <Box component="span" sx={styles.groupMeta}>
                {nombreDia} · {row.subRows?.length ?? 0} movimientos
              </Box>
            </Box>
          ),
        };
      }
      if (['tipoDeGasto', 'categoria', 'concepto', 'acciones'].includes(column.id)) {
        return { sx: { display: 'none' } };
      }
      return {};
    },
    muiTopToolbarProps: { sx: styles.topToolbar },
    renderBottomToolbar: false,
  });

  return <MaterialReactTable table={table} />;
};

export { MovimientosDelMesGrillaMRT };
