const camposEdicion = {
  contenedor: {
    '& .MuiInputBase-root': { height: '40px', fontSize: '13.5px' },
    '& .MuiInputLabel-root': { fontSize: '13.5px', transform: 'translate(14px, 10px) scale(1)' },
    '& .MuiInputLabel-root.MuiInputLabel-shrink': { fontSize: '12px', transform: 'translate(14px, -9px) scale(1)' },
    '& .MuiOutlinedInput-notchedOutline legend': { fontSize: '12px' },
  },
  dia: {
    flex: '0 0 auto',
    width: '64px',
    '& .MuiInputBase-root': { width: '100%', padding: '8.5px 6px' },
    '& .MuiInputBase-input': { fontFamily: 'var(--font-mono)', padding: 0 },
    '& .MuiInputLabel-root': { maxWidth: 'none' },
    '& .MuiInputLabel-root:not(.MuiInputLabel-shrink)': { transform: 'translate(10px, 10px) scale(1)' },
  },
  concepto: {
    '&& .input-concepto > div': { width: '100%' },
  },
  monto: {
    flex: '0 0 auto',
    width: '150px',
    '& .MuiInputBase-root': { width: '100%', paddingLeft: '8px' },
    '& .MuiInputBase-input': { fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' },
  },
  listaDesplegable: {
    fontSize: '13.5px',
    '& .MuiAutocomplete-option': { fontSize: '13.5px' },
    '& .MuiAutocomplete-groupLabel': { fontSize: '12px', lineHeight: '32px' },
    '& .MuiAutocomplete-noOptions': { fontSize: '13.5px' },
  },
};

export { camposEdicion };
