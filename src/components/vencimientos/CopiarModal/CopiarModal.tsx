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
    <Dialog
      onClose={(_, reason) => handleClose(reason)}
      open={open}
      maxWidth={false}
      PaperProps={{ sx: { width: 300, maxWidth: 'calc(100% - 32px)' } }}
    >
      <DialogTitle>
        Copiar vencimientos
        {cantidad !== undefined ? (
          <Typography sx={{ fontSize: 12, fontWeight: 400, color: 'var(--text-tertiary)', mt: 0.35 }}>
            Se copian {cantidad} vencimiento{cantidad === 1 ? '' : 's'}
          </Typography>
        ) : null}
      </DialogTitle>
      <DialogContent sx={{ pt: '16px !important' }}>
        <DatePicker
          label="Mes de destino"
          value={fechaDeCopiado}
          onChange={(date) => setFechaDeCopiado(date)}
          views={['year', 'month']}
          openTo="month"
          format="MM/YYYY"
          slotProps={{ textField: { fullWidth: true, size: 'small' } }}
        />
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
