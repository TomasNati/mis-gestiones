interface AgregarEditarModalStyles {
  loadingOverlay: SxProps;
  comprobantesSection: SxProps;
}

type SxProps = Record<string, unknown>;

export const styles: AgregarEditarModalStyles = {
  loadingOverlay: {
    position: 'absolute',
    inset: 0,
    zIndex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    bgcolor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 'var(--radius-lg)',
  },
  comprobantesSection: {
    boxShadow: 'none',
    border: '1px solid var(--border-soft)',
    borderRadius: 'var(--radius)',
    backgroundColor: 'var(--bg-inset)',
    '&:before': { display: 'none' },
    '& .MuiAccordionSummary-root': { minHeight: 38 },
    '& .MuiAccordionSummary-content': { my: 0.75 },
    '& .MuiAccordionSummary-content.Mui-expanded': { my: 0.75 },
    '& .MuiAccordionDetails-root': { pt: 0 },
    '& .MuiFormLabel-root': { fontSize: 12, color: 'var(--text-tertiary)' },
    '& .MuiInputBase-root': { fontSize: 13, backgroundColor: 'var(--bg-input)' },
    '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-soft)' },
  },
};
