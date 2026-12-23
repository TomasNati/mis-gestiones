interface FiltrosStyles {
  container: Record<string, unknown>;
  dateField: Record<string, unknown>;
  monthNav: Record<string, unknown>;
  navButton: Record<string, unknown>;
  selectField: Record<string, unknown>;
  chip: Record<string, unknown>;
  tristate: Record<string, unknown>;
  tristateYes: Record<string, unknown>;
  tristateNo: Record<string, unknown>;
  dot: Record<string, unknown>;
  actions: Record<string, unknown>;
  ghostButton: Record<string, unknown>;
}

export const styles: FiltrosStyles = {
  container: {
    display: 'flex',
    alignItems: 'flex-end',
    flexWrap: 'wrap',
    gap: '12px',
    px: 'var(--gutter)',
    py: '14px',
    borderBottom: '1px solid var(--border-soft)',
    backgroundColor: 'var(--bg-page)',
  },
  dateField: {
    width: '138px',
    '& .MuiInputBase-root': {
      height: '34px',
      fontFamily: 'var(--font-mono)',
      fontSize: '13px',
      backgroundColor: 'var(--bg-input)',
      borderColor: 'var(--border-soft)',
    },
    '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-soft)' },
    '& .MuiInputBase-input': { py: '7px' },
    '& .MuiSvgIcon-root': { fontSize: '16px', color: 'var(--text-tertiary)' },
  },
  monthNav: {
    display: 'inline-flex',
    alignItems: 'center',
    height: '34px',
    border: '1px solid var(--border-soft)',
    borderRadius: '6px',
    overflow: 'hidden',
  },
  navButton: {
    height: '32px',
    width: '32px',
    borderRadius: 0,
    color: 'var(--text-secondary)',
    '& + &': { borderLeft: '1px solid var(--border-soft)' },
    '&:hover': { backgroundColor: 'var(--bg-row-hover)' },
  },
  selectField: {
    '& .MuiInputBase-root': {
      height: '34px',
      fontSize: '13px',
      backgroundColor: 'var(--bg-input)',
    },
    '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-soft)' },
  },
  chip: {
    height: '22px',
    fontSize: '11.5px',
    backgroundColor: 'var(--accent-soft)',
    border: '1px solid var(--accent)',
    color: 'var(--text-primary)',
    '& .MuiChip-deleteIcon': { fontSize: '13px', color: 'var(--text-secondary)' },
  },
  tristate: {
    height: '34px',
    minWidth: '90px',
    justifyContent: 'flex-start',
    gap: '7px',
    px: '10px',
    textTransform: 'none',
    fontSize: '12.5px',
    fontWeight: 400,
    fontFamily: 'var(--font-body)',
    color: 'var(--text-secondary)',
    backgroundColor: 'var(--bg-input)',
    border: '1px solid var(--border-soft)',
    borderRadius: '6px',
    whiteSpace: 'nowrap',
    '& b': { fontWeight: 500, color: 'var(--text-primary)' },
    '&:hover': { backgroundColor: 'var(--bg-row-hover)', borderColor: 'var(--border-strong)' },
  },
  tristateYes: {
    borderColor: 'var(--success-border)',
    backgroundColor: 'var(--success-soft)',
    color: 'var(--success)',
  },
  tristateNo: {
    borderColor: 'var(--attention-border)',
    backgroundColor: 'var(--attention-soft)',
    color: 'var(--attention)',
  },
  dot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'var(--border-strong)',
    flexShrink: 0,
  },
  actions: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    ml: 'auto',
    height: '34px',
  },
  ghostButton: {
    textTransform: 'none',
    fontSize: '12.5px',
    color: 'var(--text-secondary)',
    '&:hover': { backgroundColor: 'var(--bg-row-hover)' },
  },
};
