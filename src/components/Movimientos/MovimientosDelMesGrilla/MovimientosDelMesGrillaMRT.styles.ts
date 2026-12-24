import type { SxProps } from '@mui/system';
import { MRT_SURFACE_PAGE, mrtTableStyleProps } from '@/components/ui/table/mrtTable';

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
  conceptoSecundario: SxProps;
  monto: SxProps;
  subtotal: SxProps;
  rowActions: SxProps;
  actionButton: SxProps;
  bulkActions: SxProps;
  bulkText: SxProps;
  bulkButton: SxProps;
  filterInput: SxProps;
  divider: SxProps;
  spacer: SxProps;
  summary: SxProps;
  filaPanel: SxProps;
  panelesAgregar: SxProps;
  filaPanelTitulo: SxProps;
  filaPanelCampos: SxProps;
  filaCampoDia: SxProps;
  filaCampoMonto: SxProps;
  filaCampoComentarios: SxProps;
  filaBoton: SxProps;
  skeleton: SxProps;
}

/** Overrides sobre `mrtTableStyleProps({ surface: MRT_SURFACE_PAGE })`. */
export const styles: MovimientosDelMesGrillaMRTStyles = {
  tableProps: {
    ...sxOf(base.muiTableProps),
    tableLayout: 'fixed',
    '& .MuiTableCell-root': { padding: '8px 12px' },
    '& .MuiTableCell-root:first-of-type': { paddingLeft: 'var(--gutter)' },
    '& .MuiTableCell-root:last-child': { paddingRight: 'var(--gutter)' },
    // Concepto absorbe el ancho restante sin forzar scroll horizontal.
    '& [data-index="4"]': { width: 'auto !important', minWidth: '0 !important' },
  },
  tablePaper: {
    ...sxOf(base.muiTablePaperProps),
    minHeight: 0,
    overflow: 'hidden',
  },
  tableContainer: {
    ...sxOf(base.muiTableContainerProps),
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
  paytype: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    height: '22px',
    px: '5px',
    pr: '8px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-soft)',
    backgroundColor: 'var(--bg-elevated)',
    fontSize: '12px',
    color: 'var(--text-secondary)',
    whiteSpace: 'nowrap',
  },
  paytypeIcon: {
    fontSize: 13,
    color: 'var(--text-tertiary)',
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
  filterInput: {
    width: 280,
    '& .MuiInputBase-root': {
      height: 'var(--control-h-sm)',
      fontSize: '12.5px',
      backgroundColor: 'var(--bg-page)',
      border: '1px solid var(--border-soft)',
      borderRadius: 'var(--radius)',
      '& input::placeholder': { color: 'var(--text-tertiary)', opacity: 1 },
    },
    '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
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
    gap: '10px',
    p: '14px var(--gutter)',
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
  filaPanelTitulo: {
    typography: 'caption',
    color: 'var(--accent)',
    fontWeight: 500,
  },
  filaPanelCampos: {
    display: 'flex',
    flexWrap: 'nowrap',
    alignItems: 'center',
    gap: '12px',
  },
  filaCampoDia: {
    flex: '0 0 auto',
    width: '75px',
    '& .MuiInputBase-root': { width: '100%' },
  },
  filaCampoMonto: {
    flex: '0 0 auto',
    width: '110px',
    '& .MuiInputBase-root': { width: '100%' },
  },
  filaCampoComentarios: {
    flex: '0 0 400px',
    minWidth: '140px',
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
