import { VencimientoPago, MovimientoDeVencimiento, VencimientoUI } from '@/lib/definitions';
import { obtenerMovimientosParaVencimientos } from '@/lib/orm/data';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);

export const diaUtc = (fecha: Date | string | dayjs.Dayjs) => dayjs.utc(fecha).startOf('day');

export type EstadoVencimientoVariant = 'success' | 'danger' | 'attention' | 'neutral';

export interface EstadoVencimiento {
  label: string;
  variant: EstadoVencimientoVariant;
  icon: 'check' | 'alert-circle' | 'clock' | null;
}

export const obtenerEstadoVencimiento = (
  vencimiento: Pick<VencimientoUI, 'pago' | 'fecha'>,
  now: Date = new Date(),
): EstadoVencimiento => {
  if (vencimiento.pago) {
    return { label: 'Pagado', variant: 'success', icon: 'check' };
  }

  const fechaDate = diaUtc(vencimiento.fecha);
  const hoy = diaUtc(now);
  const diff = fechaDate.diff(hoy, 'day');

  if (diff < 0) {
    return { label: 'Vencido', variant: 'danger', icon: 'alert-circle' };
  }
  if (diff <= 1) {
    // regla actual: diff <= 1 => row-danger (urgente)
    return { label: 'Vence en 1 día', variant: 'danger', icon: 'alert-circle' };
  }
  if (diff <= 3) {
    return { label: `Vence en ${diff} días`, variant: 'attention', icon: 'clock' };
  }
  return { label: 'Pendiente', variant: 'neutral', icon: null };
};

export const obtenerMovimientosParaVencimientosUI = async (subcategoriaId: string, pago?: VencimientoPago) => {
  const posiblesMovimientos = await obtenerMovimientosParaVencimientos(subcategoriaId);
  if (pago && !posiblesMovimientos.find((m) => m.id === pago?.id)) {
    const pagoRelacionado: MovimientoDeVencimiento = {
      id: pago.id,
      fecha: pago.fecha,
      monto: pago.monto,
    };
    posiblesMovimientos.unshift(pagoRelacionado);
  }

  return posiblesMovimientos;
};
