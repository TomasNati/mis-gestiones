import { GrupoMovimiento, InfoFilaMovimientoGrupo } from '@/lib/definitions';
import { generateUUID } from '@/lib/helpers';

type GrupoBorrador = Omit<GrupoMovimiento, 'dia'> & { dia?: number };

const redondear = (monto: number) => Math.round(monto * 100) / 100;

const crearFila = (): InfoFilaMovimientoGrupo => ({ id: generateUUID(), esRestoDelMonto: false });

const sumarAsignado = (filas: InfoFilaMovimientoGrupo[]) =>
  redondear(filas.reduce((suma, fila) => suma + (fila.esRestoDelMonto ? 0 : fila.monto || 0), 0));

const completarResto = (filas: InfoFilaMovimientoGrupo[], totalMonto?: number): InfoFilaMovimientoGrupo[] => {
  const resto = totalMonto === undefined ? undefined : redondear(totalMonto - sumarAsignado(filas));
  return filas.map((fila) => (fila.esRestoDelMonto ? { ...fila, monto: resto } : fila));
};

const validarGrupo = ({ dia, establecimiento, tipoDePago, filas }: GrupoBorrador): string[] => {
  const errores: string[] = [];
  if (!dia) errores.push('El día es requerido');
  if (!establecimiento?.trim()) errores.push('El establecimiento es requerido');
  if (!tipoDePago) errores.push('El tipo de pago es requerido');
  if (filas.length === 0) errores.push('Debe agregar al menos un movimiento');

  filas.forEach((fila, index) => {
    if (!fila.monto) {
      errores.push(`El monto es requerido en la fila ${index + 1}`);
    } else if (fila.monto < 0) {
      errores.push(`El monto no puede ser negativo en la fila ${index + 1}`);
    }
    if (!fila.concepto) errores.push(`El concepto es requerido en la fila ${index + 1}`);
  });
  return errores;
};

export { type GrupoBorrador, crearFila, completarResto, validarGrupo };
