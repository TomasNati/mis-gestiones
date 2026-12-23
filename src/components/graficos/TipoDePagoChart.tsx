'use client';

import { Box } from '@mui/material';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import LocalAtmIcon from '@mui/icons-material/LocalAtm';
import { MovimientoGastoGrilla, TipoDeMovimientoGasto } from '@/lib/definitions';
import { transformNumberToCurrenty } from '@/lib/helpers';

const SEGMENTS = [
  { key: TipoDeMovimientoGasto.Debito, label: 'Débito', Icon: AccountBalanceIcon },
  { key: TipoDeMovimientoGasto.Credito, label: 'Crédito', Icon: CreditCardIcon },
  { key: TipoDeMovimientoGasto.Efectivo, label: 'Efectivo', Icon: LocalAtmIcon },
] as const;

export const TipoDePagoChart = ({ movimientos }: { movimientos: MovimientoGastoGrilla[] }) => {
  const totals = {
    [TipoDeMovimientoGasto.Efectivo]: 0,
    [TipoDeMovimientoGasto.Debito]: 0,
    [TipoDeMovimientoGasto.Credito]: 0,
  };
  for (const m of movimientos) {
    if (m.tipoDeGasto in totals) totals[m.tipoDeGasto as keyof typeof totals] += m.monto || 0;
  }
  const total = Object.values(totals).reduce((a, b) => a + b, 0) || 1;
  const max = Math.max(...SEGMENTS.map((s) => totals[s.key]), 1);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {SEGMENTS.map((seg) => {
        const value = totals[seg.key];
        const pct = (value / total) * 100;
        return (
          <Box
            key={seg.key}
            sx={{
              display: 'grid',
              gridTemplateColumns: '96px 1fr 84px',
              alignItems: 'center',
              gap: '10px',
              fontSize: '12.5px',
            }}
          >
            <Box
              sx={{
                color: 'var(--text-secondary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <seg.Icon sx={{ fontSize: 14, color: 'var(--text-tertiary)' }} />
              <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {seg.label}
              </Box>
            </Box>
            <Box sx={{ height: 14, backgroundColor: 'var(--bg-elevated)', borderRadius: '3px', overflow: 'hidden' }}>
              <Box
                sx={{
                  height: '100%',
                  width: `${(value / max) * 100}%`,
                  backgroundColor: 'var(--accent)',
                  borderRadius: '0 3px 3px 0',
                }}
              />
            </Box>
            <Box
              sx={{
                fontFamily: 'var(--font-mono)',
                fontVariantNumeric: 'tabular-nums',
                color: 'var(--text-primary)',
                textAlign: 'right',
                whiteSpace: 'nowrap',
              }}
            >
              {transformNumberToCurrenty(value, 0)}
              <Box component="small" sx={{ color: 'var(--text-tertiary)', ml: '4px', fontSize: '11px' }}>
                {Math.round(pct)}%
              </Box>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
};
