import type { SxProps } from '@mui/system';
import { TipoDeMovimientoGasto } from '@/lib/definitions';

interface ColoresTipoDePago {
  texto: string;
  icono: string;
  fondo: string;
  borde: string;
}

const coloresTipoDePago: Record<TipoDeMovimientoGasto, ColoresTipoDePago> = {
  [TipoDeMovimientoGasto.Efectivo]: {
    texto: 'var(--accent)',
    icono: 'var(--accent)',
    fondo: 'var(--accent-soft)',
    borde: 'rgba(68, 147, 248, 0.4)',
  },
  [TipoDeMovimientoGasto.Debito]: {
    texto: 'var(--success)',
    icono: 'var(--success)',
    fondo: 'var(--success-soft)',
    borde: 'var(--success-border)',
  },
  [TipoDeMovimientoGasto.Credito]: {
    texto: '#ab7ff8',
    icono: 'var(--done)',
    fondo: 'var(--done-soft)',
    borde: 'var(--done-border)',
  },
};

const pillTipoDePago = (tipoDePago: TipoDeMovimientoGasto) => {
  const { texto, icono, fondo, borde } = coloresTipoDePago[tipoDePago];
  return { color: texto, backgroundColor: fondo, borderColor: borde, '& svg': { color: icono } };
};

const segmentado: SxProps = {
  display: 'inline-flex',
  gap: '2px',
  height: '40px',
  p: '2px',
  border: '1px solid var(--border-soft)',
  borderRadius: 'var(--radius)',
  backgroundColor: 'var(--bg-inset)',
};

const botonSegmentado = (tipoDePago: TipoDeMovimientoGasto, seleccionado: boolean): SxProps => {
  const { icono, fondo, borde } = coloresTipoDePago[tipoDePago];
  return {
    width: '34px',
    height: '100%',
    p: 0,
    borderRadius: '4px',
    border: '1px solid',
    borderColor: seleccionado ? borde : 'transparent',
    backgroundColor: seleccionado ? fondo : 'transparent',
    '&:hover': { backgroundColor: seleccionado ? fondo : 'var(--bg-elevated)' },
    '& svg': { color: icono, fontSize: 18 },
  };
};

export { pillTipoDePago, segmentado, botonSegmentado };
