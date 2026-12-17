import { SxProps } from '@mui/system';

interface SeleccionadorPeriodoStyles {
  exclusiveContainer: SxProps;
  exclusiveNavButton: SxProps;
  exclusiveTab: SxProps;
  chevronIcon: SxProps;
  exclusiveYearSelect: SxProps;
  exclusiveYearMenuItem: SxProps;
  multiContainer: SxProps;
  yearFormControl: SxProps;
  yearSelect: SxProps;
  multiTab: SxProps;
  currentDot: SxProps;
}

export const styles: SeleccionadorPeriodoStyles = {
  exclusiveContainer: {
    display: 'flex',
    alignItems: 'center',
    borderBottom: '1px solid var(--border-soft)',
    overflowX: 'auto',
    gap: 0,
    px: '28px',
    '&::-webkit-scrollbar': { height: 0 },
  },
  exclusiveNavButton: {
    background: 'none',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    p: '10px 4px',
    transition: 'color .15s ease',
    '&:hover': { color: 'var(--text-primary)' },
  },
  exclusiveTab: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '10px 0 12px',
    mx: '11px',
    fontSize: '13.5px',
    fontFamily: "'IBM Plex Sans', sans-serif",
    whiteSpace: 'nowrap',
    transition: 'color .15s ease, border-color .15s ease',
  },
  chevronIcon: {
    fontSize: 18,
  },
  exclusiveYearSelect: {
    fontSize: '13px',
    fontFamily: "'IBM Plex Sans', sans-serif",
    color: 'var(--text-secondary)',
    '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-soft)' },
    '& .Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-soft)' },
    '& .MuiSelect-select': { py: '4px', pr: '22px' },
    '& .MuiSvgIcon-root': { color: 'var(--text-secondary)', fontSize: '16px' },
  },
  exclusiveYearMenuItem: {
    fontFamily: "'IBM Plex Sans', sans-serif",
    fontSize: '13px',
  },
  multiContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: 0,
    overflowX: 'auto',
    px: 'var(--gutter)',
    borderBottom: '1px solid var(--border-soft)',
    minHeight: 44,
    '&::-webkit-scrollbar': { height: 0 },
  },
  yearFormControl: {
    width: 84,
    mr: '6px',
    flexShrink: 0,
  },
  yearSelect: {
    fontSize: '13px',
    fontFamily: "'IBM Plex Sans', sans-serif",
    color: 'var(--text-secondary)',
    '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
    '&:hover .MuiOutlinedInput-notchedOutline': { border: 'none' },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': { border: 'none' },
    '& .MuiSelect-select': { py: '6px', pr: '22px !important', pl: '4px' },
    '& .MuiSvgIcon-root': { color: 'var(--text-tertiary)', fontSize: '16px' },
  },
  multiTab: {
    background: 'none',
    border: 'none',
    borderBottom: '2px solid transparent',
    cursor: 'pointer',
    padding: '10px 6px 8px',
    mx: '3px',
    fontSize: '13px',
    fontFamily: "'IBM Plex Sans', sans-serif",
    whiteSpace: 'nowrap',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    transition: 'color .15s ease, border-color .15s ease',
  },
  currentDot: {
    width: 5,
    height: 5,
    borderRadius: '50%',
    backgroundColor: 'var(--accent)',
    flexShrink: 0,
  },
};
