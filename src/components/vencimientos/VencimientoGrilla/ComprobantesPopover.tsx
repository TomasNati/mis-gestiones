import { ComprobantePagoBusqueda } from '@/lib/definitions';
import { Box, Button, CircularProgress, Popover, Typography } from '@mui/material';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';

interface ComprobantesPopoverProps {
  anchorEl: HTMLElement | null;
  comprobantes: ComprobantePagoBusqueda[];
  descargando: string | null;
  onClose: () => void;
  onDescargar: (comprobante: ComprobantePagoBusqueda) => void;
  onGestionar?: () => void;
  subcategoria?: string;
}

export const ComprobantesPopover = ({
  anchorEl,
  comprobantes,
  descargando,
  onClose,
  onDescargar,
  onGestionar,
  subcategoria,
}: ComprobantesPopoverProps) => (
  <Popover
    open={Boolean(anchorEl)}
    anchorEl={anchorEl}
    onClose={onClose}
    anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
    transformOrigin={{ vertical: 'top', horizontal: 'left' }}
    slotProps={{ paper: { sx: { mt: 0.75, minWidth: 320, maxWidth: 460, borderRadius: '10px' } } }}
  >
    <Box sx={{ p: 1.25, borderBottom: '1px solid var(--border-muted)', display: 'flex', alignItems: 'center', gap: 1 }}>
      <Typography sx={{ fontSize: 13, color: 'var(--text-secondary)', flex: 1 }}>
        <Box component="b" sx={{ color: 'var(--text-primary)', fontWeight: 600 }}>{comprobantes.length} comprobante{comprobantes.length === 1 ? '' : 's'}</Box>
        {subcategoria ? ` · ${subcategoria}` : ''}
      </Typography>
      {onGestionar ? (
        <Button size="small" variant="text" onClick={() => { onClose(); onGestionar(); }} sx={{ fontSize: 12, minWidth: 0 }}>
          Gestionar
        </Button>
      ) : null}
    </Box>
    <Box sx={{ p: 0.5 }}>
      {comprobantes.map((comprobante) => {
        const busy = descargando === comprobante.id;
        const canDownload = Boolean(comprobante.path);
        return (
          <Box
            key={comprobante.id}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              px: 1,
              py: 0.9,
              borderRadius: '8px',
              '&:hover': { backgroundColor: 'var(--bg-row-hover)' },
            }}
          >
            <DescriptionOutlinedIcon sx={{ fontSize: 16, color: 'var(--text-tertiary)', flexShrink: 0 }} />
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography sx={{ fontSize: 13, color: 'var(--text-primary)', wordBreak: 'break-word', lineHeight: 1.35 }}>
                {comprobante.nombre}
              </Typography>
              {!canDownload ? (
                <Typography sx={{ fontSize: 11.5, color: 'var(--attention)', mt: 0.25 }}>Sin ruta de descarga</Typography>
              ) : null}
            </Box>
            <Box sx={{ flexShrink: 0 }}>
              <Button
                size="small"
                variant="text"
                disabled={!canDownload || busy}
                aria-label={canDownload ? `Descargar ${comprobante.nombre}` : 'Descargar no disponible'}
                title={
                  canDownload
                    ? `Descargar ${comprobante.nombre}`
                    : 'La subcategoría no tiene carpeta de comprobantes: no se puede resolver la ruta'
                }
                onClick={() => onDescargar(comprobante)}
                sx={{ minWidth: 32, width: 32, height: 32, p: 0, color: 'var(--text-secondary)' }}
              >
                {busy ? <CircularProgress size={14} /> : <DownloadOutlinedIcon sx={{ fontSize: 16 }} />}
              </Button>
            </Box>
          </Box>
        );
      })}
    </Box>
  </Popover>
);
