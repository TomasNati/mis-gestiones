'use client';

import { useState } from 'react';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  IconButton,
  TextField,
  Tooltip,
} from '@mui/material';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { BuscarVencimientosPayload, Subcategoria } from '@/lib/definitions';
import { styles } from './Filtros.styles';

type FiltersTypes = dayjs.Dayjs | Subcategoria[] | boolean | null;

export interface Filters {
  desde: dayjs.Dayjs | null;
  hasta: dayjs.Dayjs | null;
  tipos: Subcategoria[] | null;
  esAnual: boolean | null;
  pagado: boolean | null;
  [index: string]: FiltersTypes;
}

export const FILTERS_DEFAULT: Filters = {
  desde: dayjs().startOf('month'),
  hasta: dayjs().endOf('month').startOf('day'),
  tipos: null,
  esAnual: null,
  pagado: null,
};

interface FilterComponentProps {
  tiposDeVencimientos: Subcategoria[];
  onBuscar: (payload: BuscarVencimientosPayload) => void;
}

const labelStyle = {
  fontSize: '11.5px',
  color: 'var(--text-tertiary)',
  mb: 0.5,
  display: 'block',
  lineHeight: 1.2,
};

const fieldStyle = {
  display: 'flex',
  flexDirection: 'column' as const,
  minWidth: 0,
};

const buildPayload = (filters: Filters): BuscarVencimientosPayload => ({
  ...filters,
  tipos: filters.tipos?.map(({ id }) => id) || null,
  desde: filters.desde ? filters.desde.toDate() : null,
  hasta: filters.hasta ? filters.hasta.toDate() : null,
});

const Tristate = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean | null;
  onChange: () => void;
}) => {
  const text = value === null ? 'cualquiera' : value === true ? <b>Sí</b> : <b>No</b>;
  return (
    <Box sx={fieldStyle}>
      <Box sx={labelStyle}>{label}</Box>
      <Tooltip title="Clic para alternar: cualquiera · sí · no">
        <Button
          type="button"
          onClick={onChange}
          sx={{
            ...styles.tristate,
            ...(value === true && styles.tristateYes),
            ...(value === false && styles.tristateNo),
          }}
        >
          <Box component="span" sx={styles.dot} />
          {text}
        </Button>
      </Tooltip>
    </Box>
  );
};

const FilterComponent = ({ tiposDeVencimientos, onBuscar }: FilterComponentProps) => {
  const [filters, setFilters] = useState<Filters>({ ...FILTERS_DEFAULT });

  const handleChange = (field: string, value: FiltersTypes) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleTristateChange = (field: 'esAnual' | 'pagado') => {
    setFilters((prev) => {
      const newValue = prev[field] === false ? true : prev[field] === true ? null : false;
      return { ...prev, [field]: newValue };
    });
  };

  const onMoverMeses = (delta: -1 | 1) => {
    setFilters((prev) => ({
      ...prev,
      desde: prev.desde ? prev.desde.add(delta, 'month').startOf('month') : null,
      hasta: prev.hasta ? prev.hasta.add(delta, 'month').endOf('month').startOf('day') : null,
    }));
  };

  const handleLimpiar = () => {
    const limpios = { ...FILTERS_DEFAULT };
    setFilters(limpios);
    onBuscar(buildPayload(limpios));
  };

  return (
    <Box sx={styles.container}>
      <Box sx={fieldStyle}>
        <Box sx={labelStyle}>Desde</Box>
        <DatePicker
          value={filters.desde}
          onChange={(value) => handleChange('desde', value)}
          maxDate={filters.hasta || undefined}
          format="DD/MM/YYYY"
          slotProps={{ textField: { size: 'small', sx: styles.dateField, inputProps: { 'aria-label': 'Desde' } } }}
        />
      </Box>

      <Box sx={fieldStyle}>
        <Box sx={labelStyle}>Hasta</Box>
        <DatePicker
          value={filters.hasta}
          onChange={(value) => handleChange('hasta', value)}
          minDate={filters.desde || undefined}
          format="DD/MM/YYYY"
          slotProps={{ textField: { size: 'small', sx: styles.dateField, inputProps: { 'aria-label': 'Hasta' } } }}
        />
      </Box>

      <Box sx={styles.monthNav}>
        <Tooltip title="Mes anterior">
          <IconButton size="small" onClick={() => onMoverMeses(-1)} sx={styles.navButton} aria-label="Mes anterior">
            <ChevronLeftIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Mes siguiente">
          <IconButton size="small" onClick={() => onMoverMeses(1)} sx={styles.navButton} aria-label="Mes siguiente">
            <ChevronRightIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{ ...fieldStyle, width: 250 }}>
        <Box sx={labelStyle}>Tipo</Box>
        <Autocomplete
          options={tiposDeVencimientos}
          getOptionLabel={(option: Subcategoria) => option.nombre}
          value={filters.tipos || []}
          multiple
          filterSelectedOptions
          size="small"
          onChange={(_, value) => handleChange('tipos', value)}
          renderTags={(value, getTagProps) =>
            value.map((option, index) => {
              const { key, ...tagProps } = getTagProps({ index });
              return <Chip key={key} label={option.nombre} size="small" {...tagProps} sx={styles.chip} />;
            })
          }
          renderInput={(params) => <TextField {...params} sx={styles.selectField} placeholder="Todos" />}
        />
      </Box>

      <Tristate label="Anual" value={filters.esAnual} onChange={() => handleTristateChange('esAnual')} />
      <Tristate label="Pagado" value={filters.pagado} onChange={() => handleTristateChange('pagado')} />

      <Box sx={styles.actions}>
        <Button size="small" variant="text" color="inherit" onClick={handleLimpiar} sx={styles.ghostButton}>
          Limpiar
        </Button>
        <Button
          size="small"
          variant="contained"
          startIcon={<SearchOutlinedIcon sx={{ fontSize: 16 }} />}
          onClick={() => onBuscar(buildPayload(filters))}
        >
          Buscar
        </Button>
      </Box>
    </Box>
  );
};

export { FilterComponent };
