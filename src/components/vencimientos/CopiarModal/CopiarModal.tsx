'use client';

import { useState } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs from 'dayjs';

interface CopiarModalProps {
  open: boolean;
  onCopiar: (fecha: Date) => void;
  onClose: () => void;
  fechaInicial?: Date | null;
  cantidad?: number;
}

export const CopiarModal = ({ onCopiar, onClose, open, fechaInicial, cantidad }: CopiarModalProps) => {
  const [fechaDeCopiado, setFechaDeCopiado] = useState<dayjs.Dayjs | null>(
    dayjs(fechaInicial ?? dayjs().add(1, 'month').toDate()),
  );

  const handleCopiar = () => {
    if (fechaDeCopiado) {
      onCopiar(fechaDeCopiado.toDate());
    }
  };

  const handleClose = (reason: string) => {
    if (reason !== 'backdropClick' && reason !== 'escapeKeyDown') {
      onClose();
    }
  };

  return (
    <Dialog onClose={(_, reason) => handleClose(reason)} open={open} maxWidth="xs" fullWidth>
      <DialogTitle>
        Copiar vencimientos
        {cantidad !== undefined ? (
          <Typography sx={{ fontSize: 12, fontWeight: 400, color: 'var(--text-tertiary)', mt: 0.35 }}>
            Se copian {cantidad} vencimiento{cantidad === 1 ? '' : 's'}
          </Typography>
        ) : null}
      </DialogTitle>
      <DialogContent sx={{ pt: '16px !important' }}>
        <Typography sx={{ fontSize: 13, color: 'var(--text-secondary)', mb: 2, lineHeight: 1.5 }}>
          Se van a copiar los vencimientos seleccionados al mes que elijas. La fecha y el estado de pago no se copian.
        </Typography>
        <DatePicker
          label="Mes de destino"
          value={fechaDeCopiado}
          onChange={(date) => setFechaDeCopiado(date)}
          views={['year', 'month']}
          openTo="month"
          format="MM/YYYY"
          slotProps={{ textField: { fullWidth: true, size: 'small' } }}
        />
        <Typography sx={{ fontSize: 12, color: 'var(--text-tertiary)', mt: 1.25 }}>
          Solo se elige mes y año: se conserva el día de cada vencimiento.
        </Typography>
        <Box sx={{ mt: 1.75, px: 1.25, py: 1, borderRadius: 'var(--radius)', backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-muted)', fontSize: 12, color: 'var(--text-secondary)' }}>
          Los montos se copian sin ajustar; revisalos después.
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => handleClose('')} color="inherit" sx={{ textTransform: 'none' }}>
          Cancelar
        </Button>
        <Button onClick={handleCopiar} color="primary" variant="contained" disabled={!fechaDeCopiado} sx={{ textTransform: 'none' }}>
          Copiar{cantidad ? ` ${cantidad} vencimiento${cantidad === 1 ? '' : 's'}` : ''}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
