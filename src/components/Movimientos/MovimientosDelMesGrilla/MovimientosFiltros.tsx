'use client';

import { useId, useState } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FilterAltOutlinedIcon from '@mui/icons-material/FilterAltOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import {
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Popover,
  TextField,
} from '@mui/material';
import { TipoDeMovimientoGasto } from '@/lib/definitions';
import { styles } from './MovimientosFiltros.styles';

export interface FiltrosMovimientos {
  tiposDePago: TipoDeMovimientoGasto[];
  categoria: string;
  subcategoria: string;
  comentarios: string;
}

// Por defecto se excluye Crédito para no duplicar el gasto (se imputa al mes del resumen).
export const FILTROS_MOVIMIENTOS_DEFAULT: FiltrosMovimientos = {
  tiposDePago: [TipoDeMovimientoGasto.Efectivo, TipoDeMovimientoGasto.Debito],
  categoria: '',
  subcategoria: '',
  comentarios: '',
};

const OPCIONES_TIPO_DE_PAGO: { value: TipoDeMovimientoGasto; label: string }[] = [
  { value: TipoDeMovimientoGasto.Efectivo, label: 'Efectivo' },
  { value: TipoDeMovimientoGasto.Debito, label: 'Débito' },
  { value: TipoDeMovimientoGasto.Credito, label: 'Crédito' },
];

interface MovimientosFiltrosProps {
  filtros: FiltrosMovimientos;
  onFiltrosChange: (filtros: FiltrosMovimientos) => void;
}

/**
 * Segunda toolbar de Movimientos del mes (`.toolbar.filters-bar` del mockup):
 * popup con tipo de pago (opciones fijas), categoría y subcategoría (inputs de
 * texto), chips de filtros activos y buscador exclusivo de comentarios.
 */
export const MovimientosFiltros = ({ filtros, onFiltrosChange }: MovimientosFiltrosProps) => {
  const popoverId = useId();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const chips = [
    ...filtros.tiposDePago.map((valor) => ({
      key: `tipo|${valor}`,
      facet: 'Tipo de pago',
      valor: OPCIONES_TIPO_DE_PAGO.find((opcion) => opcion.value === valor)?.label ?? valor,
      quitar: () =>
        onFiltrosChange({
          ...filtros,
          tiposDePago: filtros.tiposDePago.filter((actual) => actual !== valor),
        }),
    })),
    ...(filtros.categoria.trim()
      ? [
          {
            key: 'categoria',
            facet: 'Categoría',
            valor: filtros.categoria.trim(),
            quitar: () => onFiltrosChange({ ...filtros, categoria: '' }),
          },
        ]
      : []),
    ...(filtros.subcategoria.trim()
      ? [
          {
            key: 'subcategoria',
            facet: 'Subcategoría',
            valor: filtros.subcategoria.trim(),
            quitar: () => onFiltrosChange({ ...filtros, subcategoria: '' }),
          },
        ]
      : []),
  ];

  const toggleTipoDePago = (valor: TipoDeMovimientoGasto) => {
    const actuales = filtros.tiposDePago;
    const siguientes = actuales.includes(valor)
      ? actuales.filter((actual) => actual !== valor)
      : [...actuales, valor];
    onFiltrosChange({ ...filtros, tiposDePago: siguientes });
  };

  const limpiar = () => {
    onFiltrosChange({ ...FILTROS_MOVIMIENTOS_DEFAULT });
    setAnchorEl(null);
  };

  return (
    <Box sx={styles.bar}>
      <Button
        variant="outlined"
        aria-haspopup="dialog"
        aria-expanded={anchorEl !== null}
        aria-controls={anchorEl !== null ? popoverId : undefined}
        onClick={(event) => setAnchorEl(event.currentTarget)}
        sx={styles.filtrosButton}
      >
        <FilterAltOutlinedIcon />
        Filtros
        {chips.length > 0 && (
          <Box component="span" sx={styles.countBadge}>
            {chips.length}
          </Box>
        )}
        <ExpandMoreIcon />
      </Button>

      <Popover
        id={popoverId}
        open={anchorEl !== null}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        // MUI Modal's focus trap can loop when a Popover lives on the same page
        // as Material React Table (both fight for focus).
        disableEnforceFocus
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { sx: styles.popover } }}
      >
        <Box sx={styles.popoverHeader}>
          <Box component="span">
            <b>Filtros</b> · combiná los criterios
          </Box>
          <Button size="small" onClick={limpiar} sx={styles.popoverClear}>
            Limpiar
          </Button>
        </Box>

        <Box sx={styles.grupo}>
          <Box sx={styles.grupoTitulo}>Tipo de pago</Box>
          <Box sx={styles.opciones}>
            {OPCIONES_TIPO_DE_PAGO.map(({ value, label }) => (
              <FormControlLabel
                key={value}
                control={
                  <Checkbox
                    size="small"
                    checked={filtros.tiposDePago.includes(value)}
                    onChange={() => toggleTipoDePago(value)}
                  />
                }
                label={label}
                sx={styles.opcion}
              />
            ))}
          </Box>
        </Box>

        <Box sx={styles.grupo}>
          <Box sx={styles.grupoTitulo}>Categoría</Box>
          <TextField
            size="small"
            value={filtros.categoria}
            onChange={(event) => onFiltrosChange({ ...filtros, categoria: event.target.value })}
            placeholder="Buscar categoría…"
            sx={styles.popoverInput}
            slotProps={{
              htmlInput: { 'aria-label': 'Filtrar por categoría' },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlinedIcon sx={{ fontSize: 16 }} />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Box>

        <Box sx={styles.grupo}>
          <Box sx={styles.grupoTitulo}>Subcategoría</Box>
          <TextField
            size="small"
            value={filtros.subcategoria}
            onChange={(event) => onFiltrosChange({ ...filtros, subcategoria: event.target.value })}
            placeholder="Buscar subcategoría…"
            sx={styles.popoverInput}
            slotProps={{
              htmlInput: { 'aria-label': 'Filtrar por subcategoría' },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlinedIcon sx={{ fontSize: 16 }} />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Box>
      </Popover>

      <Box sx={styles.chips}>
        {chips.map(({ key, facet, valor, quitar }) => (
          <Chip
            key={key}
            size="small"
            label={
              <>
                <Box component="span" sx={styles.chipFacet}>
                  {facet}
                </Box>
                {valor}
              </>
            }
            onDelete={quitar}
            sx={styles.chip}
          />
        ))}
      </Box>

      <Box sx={styles.spacer} />

      <TextField
        size="small"
        value={filtros.comentarios}
        onChange={(event) => onFiltrosChange({ ...filtros, comentarios: event.target.value })}
        placeholder="Filtrar comentarios…"
        sx={styles.search}
        slotProps={{
          htmlInput: { 'aria-label': 'Filtrar por comentarios' },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchOutlinedIcon sx={{ fontSize: 16 }} />
              </InputAdornment>
            ),
            endAdornment: filtros.comentarios ? (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  aria-label="Limpiar búsqueda de comentarios"
                  title="Limpiar búsqueda"
                  onClick={() => onFiltrosChange({ ...filtros, comentarios: '' })}
                >
                  <CloseIcon sx={{ fontSize: 14 }} />
                </IconButton>
              </InputAdornment>
            ) : null,
          },
        }}
      />
    </Box>
  );
};
