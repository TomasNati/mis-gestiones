import { Box, Checkbox, IconButton, TextField } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { CategoriaUIMovimiento, InfoFilaMovimientoGrupo } from '@/lib/definitions';
import { camposEdicion } from '../campos.styles';
import { Concepto } from '../Concepto/Concepto';
import { MontoFormula } from '../Monto/MontoFormula';
import { styles } from './GrupoModal.styles';

interface FilaGrupoModalProps {
  fila: InfoFilaMovimientoGrupo;
  numero: number;
  categoriasMovimiento: CategoriaUIMovimiento[];
  restoHabilitado: boolean;
  onEditar: (id: string, cambios: Partial<InfoFilaMovimientoGrupo>) => void;
  onEliminar: (id: string) => void;
}

const FilaGrupoModal = ({
  fila,
  numero,
  categoriasMovimiento,
  restoHabilitado,
  onEditar,
  onEliminar,
}: FilaGrupoModalProps) => (
  <tr>
    <td>
      <Box sx={camposEdicion.monto}>
        <MontoFormula
          key={fila.esRestoDelMonto ? `resto:${fila.monto}` : 'editable'}
          valorInicial={fila.monto}
          onChange={(monto) => onEditar(fila.id, { monto })}
          ariaLabel={`Monto fila ${numero}`}
          disabled={fila.esRestoDelMonto}
        />
      </Box>
    </td>
    <td>
      <Checkbox
        size="small"
        checked={fila.esRestoDelMonto}
        disabled={!fila.esRestoDelMonto && !restoHabilitado}
        onChange={(event) => onEditar(fila.id, { esRestoDelMonto: event.target.checked })}
        inputProps={{ 'aria-label': `Resto fila ${numero}` }}
        sx={styles.checkbox}
      />
    </td>
    <td>
      <Box sx={camposEdicion.concepto}>
        <Concepto
          categoriasMovimiento={categoriasMovimiento}
          conceptoInicial={fila.concepto ?? null}
          onConceptoModificado={(concepto) => onEditar(fila.id, { concepto })}
          onTabPressed={() => {}}
          ariaLabel={`Concepto fila ${numero}`}
          listaCompacta
          size="small"
        />
      </Box>
    </td>
    <td>
      <TextField
        size="small"
        fullWidth
        placeholder="Opcional"
        value={fila.comentario ?? ''}
        onChange={(event) => onEditar(fila.id, { comentario: event.target.value })}
        slotProps={{ htmlInput: { 'aria-label': `Comentarios fila ${numero}` } }}
      />
    </td>
    <td>
      <IconButton
        aria-label={`Quitar fila ${numero}`}
        title="Quitar"
        onClick={() => onEliminar(fila.id)}
        sx={styles.botonQuitar}
      >
        <DeleteIcon sx={{ fontSize: 16 }} />
      </IconButton>
    </td>
  </tr>
);

export { FilaGrupoModal };
