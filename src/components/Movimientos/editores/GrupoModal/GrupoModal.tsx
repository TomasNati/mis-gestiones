import { useMemo, useState } from 'react';
import {
  Autocomplete,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
  Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import { CategoriaUIMovimiento, GrupoMovimiento, InfoFilaMovimientoGrupo } from '@/lib/definitions';
import { obtenerDiasEnElMes } from '@/lib/helpers';
import { camposEdicion } from '../campos.styles';
import { Fecha } from '../Fecha/Fecha';
import { MontoFormula } from '../Monto/MontoFormula';
import { TipoDePagoEdicion } from '../TipoDePago/TipoDePago';
import { FilaGrupoModal } from './FilaGrupoModal';
import { completarResto, crearFila, validarGrupo, type GrupoBorrador } from './grupo';
import { styles } from './GrupoModal.styles';

const establecimientos = ['Changomás', 'Farmacity', 'Oriente', 'Super Más', 'Vea', 'Kiosco Urquiza'];

const categoriaDiarioSugeridos = ['Comida', 'Gaseosas', 'Alcohol', 'Cig', 'Productos personales'];
const categoriaHogarSugeridos = ['Cosas para la casa'];

const initializeCategoriaMovimientos = (categoriasMovimiento: CategoriaUIMovimiento[]) => {
  const categoriasFiltradas = categoriasMovimiento.filter(
    (categoria) =>
      (categoriaDiarioSugeridos.includes(categoria.nombre) && categoria.categoriaNombre === 'Diario') ||
      (categoriaHogarSugeridos.includes(categoria.nombre) && categoria.categoriaNombre === 'Hogar'),
  );
  const restantesCategorias = categoriasMovimiento.filter(
    (categoria) => !categoriasFiltradas.some((cat) => cat.id === categoria.id),
  );

  const categoriasSugeridas: CategoriaUIMovimiento[] = categoriasFiltradas.map((categoria) => ({
    ...categoria,
    categoriaNombre: 'Sugeridos',
  }));

  return [...categoriasSugeridas, ...restantesCategorias];
};

export interface GrupoModalProps {
  open: boolean;
  onClose: () => void;
  onGuardar: (grupoMovimiento: GrupoMovimiento) => void;
  anio: number;
  mes: number;
  categoriasMovimiento: CategoriaUIMovimiento[];
}

type FormularioGrupoProps = Omit<GrupoModalProps, 'open'>;

const FormularioGrupo = ({ onClose, onGuardar, anio, mes, categoriasMovimiento }: FormularioGrupoProps) => {
  const [grupo, setGrupo] = useState<GrupoBorrador>(() => ({ dia: 1, filas: [crearFila()] }));
  const categorias = useMemo(() => initializeCategoriaMovimientos(categoriasMovimiento), [categoriasMovimiento]);

  const errores = validarGrupo(grupo);
  const tieneResto = grupo.filas.some((fila) => fila.esRestoDelMonto);
  const cantidad = grupo.filas.length;

  const actualizarGrupo = (cambios: Partial<GrupoBorrador>) =>
    setGrupo((previo) => {
      const nuevo = { ...previo, ...cambios };
      return { ...nuevo, filas: completarResto(nuevo.filas, nuevo.totalMonto) };
    });

  const actualizarFilas = (transformar: (filas: InfoFilaMovimientoGrupo[]) => InfoFilaMovimientoGrupo[]) =>
    setGrupo((previo) => ({ ...previo, filas: completarResto(transformar(previo.filas), previo.totalMonto) }));

  const handleEditarFila = (id: string, cambios: Partial<InfoFilaMovimientoGrupo>) =>
    actualizarFilas((filas) => filas.map((fila) => (fila.id === id ? { ...fila, ...cambios } : fila)));

  const handleGuardar = () => {
    if (errores.length > 0 || !grupo.dia) {
      return;
    }
    onGuardar({ ...grupo, dia: grupo.dia, establecimiento: grupo.establecimiento?.trim() });
    onClose();
  };

  return (
    <>
      <DialogTitle component="div" sx={styles.titulo}>
        <span id="grupo-modal-titulo">Agregar grupo de movimientos</span>
        <IconButton size="small" aria-label="Cerrar" onClick={onClose}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={styles.contenido}>
        <Box sx={styles.cabecera}>
          <Box sx={camposEdicion.dia}>
            <Fecha
              initialValue={grupo.dia}
              diasDelMes={obtenerDiasEnElMes(new Date(anio, mes, 1))}
              onChange={(dia) => actualizarGrupo({ dia })}
              onTabPressed={() => {}}
              label="Día"
              size="small"
            />
          </Box>
          <Autocomplete
            freeSolo
            size="small"
            options={establecimientos}
            inputValue={grupo.establecimiento ?? ''}
            onInputChange={(_, establecimiento) => actualizarGrupo({ establecimiento })}
            slotProps={{ paper: { sx: camposEdicion.listaDesplegable } }}
            renderInput={(params) => <TextField {...params} label="Establecimiento" />}
            sx={styles.establecimiento}
          />
          <TipoDePagoEdicion
            tipoDepagoInicial={grupo.tipoDePago}
            onTipoDePagoChange={(tipoDePago) => actualizarGrupo({ tipoDePago })}
            onTabPressed={() => {}}
            segmentado
          />
          <Box sx={camposEdicion.monto}>
            <MontoFormula onChange={(totalMonto) => actualizarGrupo({ totalMonto })} label="Total del ticket" />
          </Box>
        </Box>
        <Box sx={styles.tablaContenedor}>
          <Box component="table" sx={styles.tabla}>
            <thead>
              <tr>
                <th style={{ width: 158 }}>Monto</th>
                <th style={{ width: 48 }}>Resto</th>
                <th>Concepto</th>
                <th>Comentarios</th>
                <th style={{ width: 28 }} aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {grupo.filas.map((fila, index) => (
                <FilaGrupoModal
                  key={fila.id}
                  fila={fila}
                  numero={index + 1}
                  categoriasMovimiento={categorias}
                  restoHabilitado={!tieneResto}
                  onEditar={handleEditarFila}
                  onEliminar={(id) => actualizarFilas((filas) => filas.filter((f) => f.id !== id))}
                />
              ))}
            </tbody>
          </Box>
        </Box>
        <Button
          size="small"
          startIcon={<AddIcon />}
          onClick={() => actualizarFilas((filas) => [...filas, crearFila()])}
          sx={styles.botonAgregar}
        >
          Agregar movimiento
        </Button>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose}>
          Cancelar
        </Button>
        <Tooltip title={errores.length > 0 ? <Box sx={{ whiteSpace: 'pre-line' }}>{errores.join('\n')}</Box> : ''}>
          <span>
            <Button variant="contained" onClick={handleGuardar} disabled={errores.length > 0}>
              {cantidad === 1 ? 'Guardar 1 movimiento' : `Guardar ${cantidad} movimientos`}
            </Button>
          </span>
        </Tooltip>
      </DialogActions>
    </>
  );
};

export const GrupoModal = ({ open, ...formularioProps }: GrupoModalProps) => (
  <Dialog open={open} maxWidth={false} aria-labelledby="grupo-modal-titulo" PaperProps={{ sx: styles.paper }}>
    <FormularioGrupo {...formularioProps} />
  </Dialog>
);
