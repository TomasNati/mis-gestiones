import type { SxProps } from '@mui/system';

interface VencimientoGrillaStyles {
  hoyMeta: SxProps;
  hoyLabel: SxProps;
  hoyText: SxProps;
  estadoIcon: SxProps;
  vencimientoWrap: SxProps;
  vencimientoLinea: SxProps;
  vencimientoCategoria: SxProps;
  vencimientoSubcategoria: SxProps;
  vencimientoComentarios: SxProps;
  fechaWrap: SxProps;
  fechaSinConfirmar: SxProps;
  montoWrap: SxProps;
  montoCurrency: SxProps;
  anualVacio: SxProps;
  pagoWrap: SxProps;
  pagoFecha: SxProps;
  pagoDiferencia: SxProps;
  comprobantesVacio: SxProps;
  comprobantesBtn: SxProps;
  comprobantesIcon: SxProps;
  accionesWrap: SxProps;
  accionIcon: SxProps;
  actionBtn: SxProps;
  actionBtnDanger: SxProps;
  toolbar: SxProps;
  toolbarSelection: SxProps;
  toolbarSelectionText: SxProps;
  toolbarSelectionCount: SxProps;
  toolbarSelectionSum: SxProps;
  toolbarBtn: SxProps;
  toolbarBtnDanger: SxProps;
  toolbarStartIcon: SxProps;
  divider: SxProps;
  summary: SxProps;
  summaryMono: SxProps;
  spacer: SxProps;
  bottomSummary: SxProps;
  bottomCountSuccess: SxProps;
  bottomCountDanger: SxProps;
  emptyWrap: SxProps;
  emptyTitle: SxProps;
  emptyActionBtn: SxProps;
  container: SxProps;
  bottomToolbar: SxProps;
  pageSizeSelect: SxProps;
  pinnedHeadCell: SxProps;
  hoySeparatorCell: SxProps;
  hiddenCell: SxProps;
  pinnedBodyCell: SxProps;
  tableContainer: SxProps;
}

const flexCenter = {
  display: 'flex',
  alignItems: 'center',
} as const;

export const styles: VencimientoGrillaStyles = {
  hoyMeta: { display: 'flex', alignItems: 'baseline', gap: 1 },
  hoyLabel: { fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: 'var(--accent)' },
  hoyText: { fontSize: 12, color: 'var(--text-tertiary)' },
  estadoIcon: { fontSize: 12 },
  vencimientoWrap: { minWidth: 0, maxWidth: '100%' },
  vencimientoLinea: { display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 0.5, lineHeight: 1.3 },
  vencimientoCategoria: { color: 'var(--text-tertiary)' },
  vencimientoSubcategoria: { color: 'var(--text-primary)', fontWeight: 500 },
  vencimientoComentarios: {
    fontSize: 11.5,
    color: 'var(--text-tertiary)',
    lineHeight: 1.35,
    mt: 0.25,
    whiteSpace: 'normal',
    overflowWrap: 'anywhere',
  },
  fechaWrap: { display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.75 },
  fechaSinConfirmar: {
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
  },
  montoWrap: { whiteSpace: 'nowrap' },
  montoCurrency: { color: 'var(--text-tertiary)', mr: 0.5 },
  anualVacio: { color: 'var(--text-tertiary)' },
  pagoWrap: { display: 'flex', alignItems: 'center', gap: 0.5, whiteSpace: 'nowrap' },
  pagoFecha: { fontFamily: 'var(--font-mono)', fontSize: 13 },
  pagoDiferencia: { fontSize: 11.5, color: 'var(--text-tertiary)' },
  comprobantesVacio: { color: 'var(--text-tertiary)' },
  comprobantesBtn: {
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
  },
  comprobantesIcon: { fontSize: 14 },
  accionesWrap: { display: 'flex', alignItems: 'center', gap: 0.25 },
  accionIcon: { fontSize: 16 },
  actionBtn: { color: 'var(--text-secondary)' },
  actionBtnDanger: { color: 'var(--danger)' },
  toolbar: { ...flexCenter, gap: 1.25, width: '100%', flexWrap: 'wrap', py: 0.25 },
  toolbarSelection: { ...flexCenter, gap: 1, mr: 0.5 },
  toolbarSelectionText: { fontSize: 12.5, color: 'var(--text-secondary)' },
  toolbarSelectionCount: { color: 'var(--text-primary)', fontWeight: 600 },
  toolbarSelectionSum: { fontFamily: 'var(--font-mono)' },
  toolbarBtn: { fontSize: 12, color: 'var(--text-secondary)', textTransform: 'none' },
  toolbarBtnDanger: { fontSize: 12, color: 'var(--danger)', textTransform: 'none' },
  toolbarStartIcon: { fontSize: 15 },
  divider: { width: '1px', height: 20, backgroundColor: 'var(--border-soft)' },
  summary: { fontSize: 12.5, color: 'var(--text-secondary)' },
  summaryMono: { fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' },
  spacer: { flex: 1 },
  bottomSummary: { fontSize: 12, color: 'var(--text-tertiary)', py: 0.5 },
  bottomCountSuccess: { color: 'var(--success)' },
  bottomCountDanger: { color: 'var(--danger)' },
  emptyWrap: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, py: 6, px: 2, textAlign: 'center' },
  emptyTitle: { fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--text-primary)' },
  emptyActionBtn: { textTransform: 'none', borderColor: 'var(--border-soft)', color: 'var(--text-secondary)' },
  container: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
    minHeight: 0,
    maxWidth: '100%',
    overflow: 'hidden',
    '& .MuiPaper-root': { maxWidth: '100%', minHeight: 0 },
  },
  bottomToolbar: {
    minHeight: 'unset',
    padding: '10px var(--gutter)',
    borderTop: '1px solid var(--border-soft)',
    boxShadow: 'none',
    fontSize: '12.5px',
    color: 'var(--text-secondary)',
    '& .MuiAlert-root': { display: 'none' },
    '& > :last-child': { padding: 0, alignItems: 'center', gap: '12px', flexWrap: 'nowrap' },
    '& .MuiTablePagination-root': { margin: 0, padding: 0, gap: '12px', flexWrap: 'nowrap' },
    '& .MuiTablePagination-root .MuiInputLabel-root': {
      margin: 0,
      fontFamily: 'var(--font-body)',
      fontSize: '12.5px',
      color: 'var(--text-secondary)',
    },
    '& .MuiTablePagination-displayedRows': {
      margin: 0,
      fontFamily: 'var(--font-mono)',
      fontSize: '12px',
      color: 'var(--text-primary)',
    },
    '& .MuiPagination-ul': { gap: '4px' },
    '& .MuiPaginationItem-root': {
      width: 26,
      height: 26,
      minWidth: 26,
      margin: 0,
      border: 0,
      borderRadius: 'var(--radius-sm)',
      fontFamily: 'var(--font-mono)',
      fontSize: '12px',
      color: 'var(--text-secondary)',
      '&:hover': { backgroundColor: 'var(--bg-row-hover)' },
      '&.Mui-selected': { backgroundColor: 'var(--accent-emphasis)', color: '#fff' },
      '&.Mui-selected:hover': { backgroundColor: 'var(--accent-emphasis)' },
    },
  },
  pageSizeSelect: {
    fontSize: '12px',
    fontFamily: 'var(--font-mono)',
    color: 'var(--text-primary)',
  },
  pinnedHeadCell: { backgroundColor: 'var(--bg-page)', boxShadow: '-8px 0 10px -8px rgba(0, 0, 0, 0.75)', opacity: 1 },
  hoySeparatorCell: { boxShadow: 'inset 0 1px 0 var(--accent)' },
  hiddenCell: { display: 'none' },
  pinnedBodyCell: {
    backgroundColor: 'inherit',
    boxShadow: '-8px 0 10px -8px rgba(0, 0, 0, 0.75)',
    opacity: 1,
    '&:before': { display: 'none' },
  },
  tableContainer: { flex: 1, minHeight: 0, maxHeight: '100%', overflow: 'auto' },
};
