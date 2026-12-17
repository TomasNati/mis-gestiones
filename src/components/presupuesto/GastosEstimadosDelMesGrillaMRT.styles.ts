import type { CSSProperties } from 'react';

export const columnWidths = {
  descripcion: 280,
  mes: 130,
  promedio: 120,
} as const;

export const inputWidths = {
  estimate: 96,
} as const;

export const styles = {
  descriptionCell: (isCategory: boolean) => ({
    display: 'flex',
    alignItems: 'center',
    pl: isCategory ? 0 : 3,
    gap: 0.5,
    minWidth: 0,
  }),
  collapseButton: {
    border: 'none',
    background: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    p: 0,
    display: 'flex',
    alignItems: 'center',
  },
  descriptionText: (isCategory: boolean) => ({
    fontWeight: isCategory ? 600 : 400,
    color: 'var(--text-primary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  }),
  categoryCount: {
    color: 'var(--text-tertiary)',
    fontSize: 12,
    ml: 0.5,
  },
  inactiveBadge: {
    ml: 1,
    fontSize: 11,
    px: 0.75,
    py: '1px',
    borderRadius: '999px',
    border: '1px solid var(--border-soft)',
    color: 'var(--text-secondary)',
  },
  totalFooter: { fontWeight: 700 },
  monthHeader: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 0.75,
  },
  currentDot: {
    width: 5,
    height: 5,
    borderRadius: '50%',
    bgcolor: 'var(--accent)',
    flexShrink: 0,
  },
  monthHeaderCurrent: { color: 'var(--text-primary) !important' },
  monthBodyCell: (modified?: boolean) => (modified ? { boxShadow: 'inset 2px 0 0 var(--accent)' } : {}),
  categoryAmountBox: { lineHeight: 1.25 },
  categoryEstimado: { color: 'var(--text-primary)', fontSize: 13 },
  categoryReal: { color: 'var(--text-secondary)', fontSize: 11.5 },
  editableCell: { lineHeight: 1.25, cursor: 'text', minHeight: 28 },
  estimadoValue: (modified?: boolean) => ({
    color: modified ? 'var(--accent)' : 'var(--text-primary)',
    fontSize: 13,
  }),
  noData: { color: 'var(--text-tertiary)' } as CSSProperties,
  estimateInput: {
    display: 'none',
    width: inputWidths.estimate,
    marginLeft: 'auto',
    background: 'var(--bg-inset)',
    color: 'var(--text-primary)',
    border: '1px solid var(--accent)',
    borderRadius: 4,
    padding: '2px 6px',
    font: 'inherit',
    textAlign: 'right',
  } as CSSProperties,
  realValue: (color: string) => ({
    color,
    fontSize: 11.5,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '6px',
  }),
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: '50%',
    bgcolor: 'currentColor',
    flexShrink: 0,
  },
  realEmpty: { color: 'var(--text-tertiary)', fontSize: 11.5 },
  footerBox: { lineHeight: 1.25 },
  footerEstimado: { fontWeight: 700 },
  footerReal: { fontSize: 11.5, color: 'var(--text-secondary)', fontWeight: 500 },
  promedioBodyCell: { color: 'var(--text-secondary)' },
  promedioReal: { fontSize: 11.5, color: 'var(--text-tertiary)' },
  tableContainer: { maxHeight: 'calc(100vh - 340px)' },
  table: {
    width: 'max-content',
    minWidth: 0,
    '& .MuiTableCell-root': { padding: '8px 10px', verticalAlign: 'middle' },
  },
  bodyRow: (isCategoryRow: boolean, isActive: boolean, surface: string) => ({
    opacity: !isActive ? 0.55 : 1,
    backgroundColor: isCategoryRow ? 'var(--bg-panel) !important' : `${surface} !important`,
    '& .MuiTableCell-root': {
      fontWeight: isCategoryRow ? 600 : 400,
      borderBottom: '1px solid var(--border-muted)',
    },
  }),
  headCell: { fontSize: 11.5, color: 'var(--text-tertiary)', fontWeight: 600 },
};
