import type { SxProps } from '@mui/system';
import { camposEdicion } from '../campos.styles';

interface GrupoModalStyles {
  paper: SxProps;
  titulo: SxProps;
  contenido: SxProps;
  cabecera: SxProps;
  establecimiento: SxProps;
  tablaContenedor: SxProps;
  tabla: SxProps;
  checkbox: SxProps;
  botonQuitar: SxProps;
  botonAgregar: SxProps;
}

export const styles: GrupoModalStyles = {
  paper: { width: '760px', maxWidth: 'calc(100% - 32px)' },
  titulo: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' },
  contenido: {
    ...camposEdicion.contenedor,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '14px',
    pt: '20px !important',
  },
  cabecera: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', width: '100%' },
  establecimiento: { flex: '1 1 220px' },
  tablaContenedor: { width: '100%', overflowX: 'auto' },
  tabla: {
    width: '100%',
    minWidth: '640px',
    tableLayout: 'fixed',
    borderCollapse: 'collapse',
    '& th': {
      p: '0 8px 8px 0',
      textAlign: 'left',
      fontSize: '11.5px',
      fontWeight: 500,
      color: 'var(--text-tertiary)',
    },
    '& td': { p: '4px 8px 4px 0', verticalAlign: 'middle' },
    '& th:last-child, & td:last-child': { pr: 0 },
  },
  checkbox: { p: '6px' },
  botonQuitar: {
    width: '28px',
    height: '28px',
    p: 0,
    color: 'var(--text-secondary)',
    '&:hover': { color: 'var(--danger)' },
  },
  botonAgregar: { flexShrink: 0 },
};
