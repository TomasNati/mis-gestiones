import type { SxProps } from '@mui/system';
import { MRT_SURFACE_PAGE, mrtTableStyleProps } from '@/components/ui/table/mrtTable';
import { TipoDeMovimientoGasto } from '@/lib/definitions';
import { pillTipoDePago } from '../editores/TipoDePago/TipoDePago.styles';

const base = mrtTableStyleProps({ surface: MRT_SURFACE_PAGE });
const sxOf = (props: { sx?: SxProps }): Record<string, any> =>
  (props.sx ?? {}) as Record<string, any>;

interface MovimientosDelMesGrillaMRTStyles {
  tableProps: SxProps;
  tablePaper: SxProps;
  tableContainer: SxProps;
  topToolbar: SxProps;
  tableBody: SxProps;
  tableBodyRow: SxProps;
  groupInfoCell: SxProps;
  groupCell: SxProps;
  groupDay: SxProps;
  groupMeta: SxProps;
  paytype: SxProps;
  paytypeIcon: SxProps;
  conceptoWrap: SxProps;
  conceptoSecundario: SxProps;
  monto: SxProps;
  subtotal: SxProps;
  rowActions: SxProps;
  actionButton: SxProps;
  bulkActions: SxProps;
  bulkText: SxProps;
  bulkButton: SxProps;
  divider: SxProps;
  spacer: SxProps;
  summary: SxProps;
  filaPanel: SxProps;
  panelesAgregar: SxProps;
  filaPanelCampos: SxProps;
  filaCampoDia: SxProps;
  filaCampoConcepto: SxProps;
  filaCampoMonto: SxProps;
  filaCampoComentarios: SxProps;
  filaAcciones: SxProps;
  filaBoton: SxProps;
  skeleton: SxProps;
}

/** Overrides sobre `mrtTableStyleProps({ surface: MRT_SURFACE_PAGE })`. */
export const styles: MovimientosDelMesGrillaMRTStyles = {
  tableProps: {
    ...sxOf(base.muiTableProps),
    tableLayout: 'fixed',
    '& .MuiTableCell-root': { padding: '8px 12px' },
    '& .MuiTableCell-root:first-of-type': { paddingLeft: 'var(--gutter)', paddingRight: 0 },
    '& .MuiTableCell-root:last-child': { paddingRight: 'var(--gutter)' },
    // Concepto queda acotado a 500px; la columna de acciones absorbe el resto
    // sin forzar scroll horizontal ni ensanchar las demás columnas.
    '& [data-index="4"]': { width: '500px !important', minWidth: '0 !important' },
    '& [data-index="6"]': { width: 'auto !important', minWidth: '0 !important' },
    // El panel de edición cerrado no debe dejar padding ni borde (fila vacía).
    '& .MuiTableCell-root.Mui-TableBodyCell-DetailPanel': { p: 0, borderBottom: 'none' },
    '& .Mui-TableBodyCell-DetailPanel .MuiCollapse-root': { width: '100cqw' },
  },
  tablePaper: {
    ...sxOf(base.muiTablePaperProps),
    minHeight: 0,
    overflow: 'hidden',
  },
  tableContainer: {
    ...sxOf(base.muiTableContainerProps),
    containerType: 'inline-size',
    flex: 1,
    minHeight: 0,
    maxHeight: 'none',
    overflowX: 'hidden',
    overflowY: 'auto',
  },
  topToolbar: {
    ...sxOf(base.muiTopToolbarProps),
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
    flexShrink: 0,
    '& > div': {
      width: '100%',
      p: 0,
      alignItems: 'center',
      gap: '8px',
      flexWrap: 'wrap',
    },
  },
  tableBody: {
    ...sxOf(base.muiTableBodyProps),
    '& .MuiTableRow-root.mrt-group-row .MuiTableCell-root': {
      py: '6px',
    },
    '& .MuiTableRow-root.Mui-TableBodyCell-DetailPanel': {
      height: 'auto',
    },
  },
  tableBodyRow: {
    cursor: 'default',
  },
  // La celda de información del día ocupa las columnas de Tipo/Categoría/Concepto
  // en la fila de grupo (`.table tr.row-group` del mockup).
  groupInfoCell: {
    width: 'auto !important',
    minWidth: '0 !important',
    overflow: 'visible !important',
    whiteSpace: 'nowrap',
  },
  groupCell: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '2px',
    whiteSpace: 'nowrap',
  },
  groupDay: {
    fontFamily: 'var(--font-display)',
    fontSize: '14px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    marginRight: '6px',
  },
  groupMeta: {
    fontSize: '12px',
    color: 'var(--text-tertiary)',
  },
  // Variante `a` del mockup (`data-paytype-variant="a"` en finanzas-movimientos.html).
  paytype: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    height: '22px',
    px: '5px',
    pr: '8px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-soft)',
    fontSize: '12px',
    whiteSpace: 'nowrap',
    '&.debito': pillTipoDePago(TipoDeMovimientoGasto.Debito),
    '&.efectivo': pillTipoDePago(TipoDeMovimientoGasto.Efectivo),
    '&.credito': pillTipoDePago(TipoDeMovimientoGasto.Credito),
  },
  paytypeIcon: {
    fontSize: 13,
  },
  conceptoWrap: {
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
    maxWidth: '100%',
  },
  conceptoSecundario: {
    display: 'block',
    color: 'var(--text-tertiary)',
    fontSize: '12px',
    lineHeight: 1.35,
    mt: '1px',
  },
  monto: {
    textAlign: 'right',
    fontFamily: 'var(--font-mono)',
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
  },
  subtotal: {
    fontFamily: 'var(--font-mono)',
    fontSize: '12.5px',
    color: 'var(--text-secondary)',
    textAlign: 'right',
    whiteSpace: 'nowrap',
    '& b': { color: 'var(--text-primary)', fontWeight: 500 },
  },
  rowActions: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '2px',
  },
  actionButton: {
    width: '24px',
    height: '24px',
    p: 0,
    color: 'var(--text-secondary)',
    '&:hover': { color: 'var(--text-primary)' },
  },
  bulkActions: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    px: '12px',
    height: 'var(--control-h-sm)',
    border: '1px solid var(--accent-border, var(--border-soft))',
    backgroundColor: 'var(--accent-soft)',
    borderRadius: 'var(--radius)',
    fontSize: '12.5px',
  },
  bulkText: {
    fontSize: '12.5px',
    color: 'var(--text-secondary)',
    whiteSpace: 'nowrap',
    '& b': { color: 'var(--text-primary)', fontWeight: 600 },
    '& .num': {
      fontFamily: 'var(--font-mono)',
      fontVariantNumeric: 'tabular-nums',
      color: 'var(--text-primary)',
    },
  },
  bulkButton: {
    height: '24px',
    fontSize: '12px',
    px: '8px',
    minWidth: 0,
    color: 'var(--text-secondary)',
    '&:hover': { backgroundColor: 'var(--bg-row-hover)' },
  },
  divider: {
    width: '1px',
    height: '20px',
    backgroundColor: 'var(--border-muted)',
    mx: '6px',
  },
  spacer: { flex: 1 },
  summary: {
    fontSize: '12.5px',
    color: 'var(--text-secondary)',
    whiteSpace: 'nowrap',
  },
  filaPanel: {
    display: 'flex',
    flexDirection: 'column',
    p: '10px var(--gutter)',
    backgroundColor: 'var(--bg-panel)',
    borderTop: '1px solid var(--accent)',
    borderBottom: '1px solid var(--accent)',
  },
  panelesAgregar: {
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-panel)',
    flexShrink: 0,
  },
  filaPanelCampos: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '12px',
    '& .MuiInputBase-root': { height: '40px', fontSize: '13.5px' },
    '& .MuiInputLabel-root': { fontSize: '13.5px', transform: 'translate(14px, 10px) scale(1)' },
    '& .MuiInputLabel-root.MuiInputLabel-shrink': { fontSize: '12px', transform: 'translate(14px, -9px) scale(1)' },
    '& .MuiOutlinedInput-notchedOutline legend': { fontSize: '12px' },
  },
  filaCampoDia: {
    flex: '0 0 auto',
    width: '44px',
    '& .MuiInputBase-root': { width: '100%', padding: '8.5px 4px' },
    '& .MuiInputBase-input': { fontFamily: 'var(--font-mono)', padding: 0 },
    '& .MuiInputLabel-root': { maxWidth: 'none' },
    '& .MuiInputLabel-root:not(.MuiInputLabel-shrink)': { transform: 'translate(8px, 10px) scale(1)' },
  },
  filaCampoConcepto: {
    flex: '1 1 220px',
    maxWidth: '280px',
    '&& .input-concepto > div': { width: '100%' },
  },
  filaCampoMonto: {
    flex: '0 0 auto',
    width: '150px',
    '& .MuiInputBase-root': { width: '100%', paddingLeft: '8px' },
    '& .MuiInputBase-input': { fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' },
  },
  filaCampoComentarios: {
    flex: '1 1 180px',
  },
  filaAcciones: {
    display: 'flex',
    flex: '0 0 auto',
    gap: '8px',
  },
  filaBoton: {
    flex: '0 0 auto',
    minWidth: 0,
    width: '40px',
    height: '40px',
    p: 0,
  },
  skeleton: {
    opacity: 0.6,
  },
};
