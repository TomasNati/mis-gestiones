'use client';

import {
  BuscarVencimientosPayload,
  ComprobantePagoBusqueda,
  ComprobantePagoParaSubir,
  MovimientoDeVencimiento,
  Subcategoria,
  TipoDeGasto,
  VencimientoUI,
} from '@/lib/definitions';
import { obtenerSubCategorias, obtenerVencimientos } from '@/lib/orm/data';
import {
  buscarComprobantesPago,
  mensajeErrorComprobante,
  obtenerLimitesComprobantes,
  subirComprobantePago,
} from '@/lib/api';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FilterComponent, FILTERS_DEFAULT } from '@/components/vencimientos/Filtros/Filtros';
import { AgregarEditarModal, FaseGuardado } from '@/components/vencimientos/AgregarEditarModal/AgregarEditarModal';
import { persistirVencimiento, eliminarVencimiento, copiarVencimientos } from '@/lib/orm/actions';
import { Box } from '@mui/material';
import { VencimientosGrilla } from '@/components/vencimientos/VencimientoGrilla/VencimientoGrilla';
import { ConfiguracionNotificacion, Notificacion } from '@/components/Notificacion';
import { CopiarModal } from '@/components/vencimientos/CopiarModal/CopiarModal';
import { ConfirmDeleteModal } from '@/components/comun/ConfirmDeleteModal';
import { toUTC } from '@/lib/helpers';
import {
  obtenerMovimientosParaVencimientosUI,
  obtenerEstadoVencimiento,
} from '@/components/vencimientos/vencimientosUtils';
import { PageHeader, StatsCluster } from '@/components/ui';
import type { StatItem } from '@/components/ui';

const buscarVencimientoPayloadDefault: BuscarVencimientosPayload = {
  desde: toUTC(FILTERS_DEFAULT.desde?.toDate() || new Date()),
  hasta: toUTC(FILTERS_DEFAULT.hasta?.toDate() || new Date()),
  tipos: null,
  esAnual: null,
  pagado: null,
};

const formatARS = (n: number) => `$ ${Math.round(n).toLocaleString('es-AR')}`;

const primerDiaDelMes = (fecha: Date) => new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), 1));
const ultimoDiaDelMes = (fecha: Date) => new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth() + 1, 0));

const Vencimientos = () => {
  const [vencimientos, setVencimientos] = useState<VencimientoUI[]>([]);
  const [tiposDeVencimientos, setTiposDeVencimientos] = useState<Subcategoria[]>([]);
  const [showAgregarEditarModal, setShowAgregarEditarModal] = useState(false);
  const [showCopiarModal, setShowCopiarModal] = useState(false);
  const [vencimientosACopiar, setVencimientosACopiar] = useState<VencimientoUI[]>([]);
  const [fechaCopiaInicial, setFechaCopiaInicial] = useState<Date | null>(null);
  const [confirmacionEliminar, setConfirmacionEliminar] = useState<string[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [vencimientoAEditar, setVencimientoAEditar] = useState<VencimientoUI | undefined>(undefined);
  const [posiblesPagos, setPosiblesPagos] = useState<MovimientoDeVencimiento[]>([]);
  const [buscarVencimientoPayload, setBuscarVencimientoPayload] = useState<BuscarVencimientosPayload>({
    ...buscarVencimientoPayloadDefault,
  });
  const [maxUploadBytes, setMaxUploadBytes] = useState<number | null>(null);
  const [comprobantesPorVencimiento, setComprobantesPorVencimiento] = useState<
    Record<string, ComprobantePagoBusqueda[]>
  >({});
  const requestComprobantesRef = useRef(0);
  const notificarError = (mensaje: string) => setConfigNotificacion({ open: true, severity: 'error', mensaje });
  const [configNotificacion, setConfigNotificacion] = useState<ConfiguracionNotificacion>({
    open: false,
    severity: 'success',
    mensaje: '',
  });

  const buscarVencimientos = async (payload: BuscarVencimientosPayload) => {
    setIsLoading(true);
    const vencimientosObtenidos = await obtenerVencimientos(payload);
    setVencimientos(vencimientosObtenidos);
    setIsLoading(false);
  };

  useEffect(() => {
    const fetchTiposDeVencimientos = async () => {
      const subcategorias = await obtenerSubCategorias(TipoDeGasto.Fijo);
      subcategorias.sort((a, b) => a.nombre.localeCompare(b.nombre));
      setTiposDeVencimientos(subcategorias);
    };

    const fetchVencimientos = async () => {
      setIsLoading(true);
      const vencimientosObtenidos = await obtenerVencimientos(buscarVencimientoPayload);
      setVencimientos(vencimientosObtenidos);
      setIsLoading(false);
    };

    fetchTiposDeVencimientos();
    fetchVencimientos();
  }, [buscarVencimientoPayload]);

  useEffect(() => {
    const vencimientosConId = vencimientos.filter((vencimiento): vencimiento is VencimientoUI & { id: string } =>
      Boolean(vencimiento.id),
    );
    const token = (requestComprobantesRef.current += 1);

    const fetchComprobantes = async () => {
      if (!vencimientosConId.length) {
        setComprobantesPorVencimiento({});
        return;
      }
      const respuesta = await buscarComprobantesPago(vencimientosConId.map(({ id }) => id));

      if (token !== requestComprobantesRef.current) {
        return;
      }

      const porVencimiento: Record<string, ComprobantePagoBusqueda[]> = {};
      respuesta.comprobantes.forEach(({ vencimiento_id, comprobantes }) => {
        porVencimiento[vencimiento_id] = comprobantes;
      });
      setComprobantesPorVencimiento(porVencimiento);
    };

    fetchComprobantes();
  }, [vencimientos]);

  useEffect(() => {
    const fetchLimites = async () => {
      const limites = await obtenerLimitesComprobantes();
      setMaxUploadBytes(limites?.max_upload_bytes ?? null);
    };

    fetchLimites();
  }, []);

  const toggleOpenAgregarEditar = () => setShowAgregarEditarModal(!showAgregarEditarModal);

  const handleAgregarVencimiento = () => {
    setVencimientoAEditar(undefined);
    setShowAgregarEditarModal(true);
  };

  const handleEditarMovimiento = async (vencimiento: VencimientoUI) => {
    const posiblesMovimientos = await obtenerMovimientosParaVencimientosUI(
      vencimiento.subcategoria.id,
      vencimiento.pago,
    );
    setPosiblesPagos(posiblesMovimientos);
    setVencimientoAEditar(vencimiento);
    setShowAgregarEditarModal(true);
  };

  const subirComprobantes = async (
    vencimientoId: string | undefined,
    vencimiento: VencimientoUI,
    comprobantes: ComprobantePagoParaSubir[],
  ): Promise<string[]> => {
    if (!comprobantes.length) {
      return [];
    }
    if (!vencimientoId) {
      return ['No se obtuvo el id del vencimiento, no se pudieron subir los comprobantes'];
    }
    const basePath = vencimiento.subcategoria.comprobantesPath;
    if (!basePath) {
      return ['La subcategoria del vencimiento no tiene comprobantes_path configurado'];
    }

    const dentroDeLimite: ComprobantePagoParaSubir[] = [];
    const erroresDescartados: string[] = [];
    comprobantes.forEach((comprobante) => {
      if (maxUploadBytes && comprobante.archivo.size > maxUploadBytes) {
        erroresDescartados.push(`${comprobante.subpath}: excede el tamaño máximo permitido`);
      } else {
        dentroDeLimite.push(comprobante);
      }
    });

    const resultados = await Promise.allSettled(
      dentroDeLimite.map((comprobante) => subirComprobantePago({ vencimientoId, basePath, comprobante })),
    );

    const erroresSubida = resultados.flatMap((resultado, indice) =>
      resultado.status === 'rejected'
        ? [`${dentroDeLimite[indice].subpath}: ${mensajeErrorComprobante(resultado.reason, 'error desconocido')}`]
        : [],
    );

    return [...erroresDescartados, ...erroresSubida];
  };

  const handleGuardarVencimiento = async (
    vencimiento: VencimientoUI,
    comprobantes: ComprobantePagoParaSubir[],
    onProgreso: (fase: FaseGuardado) => void,
  ) => {
    const resultado = await persistirVencimiento(vencimiento);

    if (!resultado.exitoso) {
      setConfigNotificacion({
        open: true,
        severity: 'error',
        mensaje: resultado.errores.join('\n'),
      });
      return;
    }

    const exitoVencimiento = vencimiento.id
      ? 'Vencimiento actualizado correctamente'
      : 'Vencimiento agregado correctamente';
    if (comprobantes.length) {
      onProgreso('subiendo');
    }
    const errores = await subirComprobantes(resultado.id, vencimiento, comprobantes);
    const subidos = comprobantes.length - errores.length;

    if (errores.length) {
      const detalleFallos =
        subidos === 0
          ? 'no se pudo subir ningún comprobante'
          : `no se pudieron subir ${errores.length} de ${comprobantes.length} comprobantes`;
      setConfigNotificacion({
        open: true,
        severity: 'error',
        mensaje: `${exitoVencimiento}, pero ${detalleFallos}:\n${errores.join('\n')}`,
      });
      setShowAgregarEditarModal(false);
      buscarVencimientos(buscarVencimientoPayload);
      return;
    }

    setConfigNotificacion({
      open: true,
      severity: 'success',
      mensaje: `${exitoVencimiento}${subidos > 0 ? `\n${subidos} comprobante(s) de pago subidos` : ''}`,
    });
    setShowAgregarEditarModal(false);
    buscarVencimientos(buscarVencimientoPayload);
  };

  const handleComprobanteEliminado = (comprobante: ComprobantePagoBusqueda) => {
    setComprobantesPorVencimiento((previos) => {
      const delVencimiento = previos[comprobante.vencimiento_id];
      if (!delVencimiento) {
        return previos;
      }
      const restantes = delVencimiento.filter(({ id }) => id !== comprobante.id);
      const actualizados = { ...previos };
      if (restantes.length) {
        actualizados[comprobante.vencimiento_id] = restantes;
      } else {
        delete actualizados[comprobante.vencimiento_id];
      }
      return actualizados;
    });
    setConfigNotificacion({
      open: true,
      severity: 'success',
      mensaje: `Comprobante ${comprobante.nombre} eliminado`,
    });
  };

  const handleBuscarVencimientos = async (payload: BuscarVencimientosPayload) => {
    setBuscarVencimientoPayload(payload);
    buscarVencimientos(payload);
  };

  const handleEliminarVencimiento = (id: string) => setConfirmacionEliminar([id]);

  const handleEliminarVarios = (ids: string[]) => {
    if (!ids.length) return;
    setConfirmacionEliminar(ids);
  };

  const confirmarEliminacion = async () => {
    const ids = confirmacionEliminar;
    setConfirmacionEliminar(null);
    if (!ids?.length) return;
    const resultados = await Promise.allSettled(ids.map((id) => eliminarVencimiento(id)));
    const errores = resultados.flatMap((resultado) =>
      resultado.status === 'rejected'
        ? [resultado.reason instanceof Error ? resultado.reason.message : 'Error al eliminar un vencimiento']
        : !resultado.value.exitoso
          ? resultado.value.errores
          : [],
    );
    const eliminados = resultados.filter((r) => r.status === 'fulfilled' && r.value.exitoso).length;
    if (errores.length) {
      setConfigNotificacion({
        open: true,
        severity: 'error',
        mensaje: `${eliminados} vencimiento(s) eliminado(s), pero hubo errores:\n${errores.join('\n')}`,
      });
    } else {
      setConfigNotificacion({
        open: true,
        severity: 'success',
        mensaje: `${eliminados} vencimiento(s) eliminado(s) correctamente`,
      });
    }
    buscarVencimientos(buscarVencimientoPayload);
  };

  const handleCopyVencimientosClicked = async (ids: string[]) => {
    setVencimientosACopiar(vencimientos.filter((v) => v.id && ids.includes(v.id)));
    setFechaCopiaInicial(null);
    setShowCopiarModal(true);
  };

  /** Acción de cabecera / estado vacío: precarga los vencimientos del mes anterior y destino = mes filtrado. */
  const handleCopiarDelMesAnterior = async () => {
    const referencia = buscarVencimientoPayload.desde || new Date();
    const inicioMesActual = primerDiaDelMes(new Date(referencia));
    const mesAnterior = new Date(Date.UTC(inicioMesActual.getUTCFullYear(), inicioMesActual.getUTCMonth() - 1, 1));
    setIsLoading(true);
    try {
      const delMesAnterior = await obtenerVencimientos({
        desde: mesAnterior,
        hasta: ultimoDiaDelMes(mesAnterior),
        tipos: null,
        esAnual: null,
        pagado: null,
      });
      setVencimientosACopiar(delMesAnterior);
      setFechaCopiaInicial(inicioMesActual);
      setShowCopiarModal(true);
    } finally {
      setIsLoading(false);
    }
  };

  /** Acción por fila: precarga el vencimiento y abre el modal con destino = mes siguiente. */
  const handleCopiarAlMesSiguiente = (vencimiento: VencimientoUI) => {
    if (!vencimiento.id) return;
    setVencimientosACopiar([vencimiento]);
    setFechaCopiaInicial(new Date(Date.UTC(vencimiento.fecha.getUTCFullYear(), vencimiento.fecha.getUTCMonth() + 1, 1)));
    setShowCopiarModal(true);
  };

  const handleCopiarVencimientos = async (fecha: Date) => {
    setIsLoading(true);
    if (vencimientosACopiar.length === 0) {
      setConfigNotificacion({
        open: true,
        severity: 'error',
        mensaje: 'No hay vencimientos seleccionados para copiar',
      });
      setShowCopiarModal(false);
      setIsLoading(false);
      return;
    }
    const resultado = await copiarVencimientos({
      vencimientosACopiar,
      fechaDeCopiado: fecha,
    });
    if (resultado.exitoso) {
      setConfigNotificacion({
        open: true,
        severity: 'success',
        mensaje: 'Vencimientos copiados correctamente',
      });
      buscarVencimientos(buscarVencimientoPayload);
    } else {
      setConfigNotificacion({
        open: true,
        severity: 'error',
        mensaje: resultado.errores.join('\n'),
      });
    }
    setShowCopiarModal(false);
    setIsLoading(false);
  };

  const fechaInicialNuevoVencimiento = useMemo(() => {
    const desde = buscarVencimientoPayload.desde;
    const hasta = buscarVencimientoPayload.hasta;
    if (!desde) return null;

    const hoy = new Date();
    const mismoMesQueHoy = (fecha: Date) =>
      fecha.getUTCFullYear() === hoy.getUTCFullYear() && fecha.getUTCMonth() === hoy.getUTCMonth();

    const esMesDeHoy = mismoMesQueHoy(desde) && (!hasta || mismoMesQueHoy(hasta));
    if (esMesDeHoy) return null;

    return new Date(Date.UTC(desde.getUTCFullYear(), desde.getUTCMonth(), 1));
  }, [buscarVencimientoPayload.desde, buscarVencimientoPayload.hasta]);

  const stats: StatItem[] = useMemo(() => {
    const total = vencimientos.reduce((acc, v) => acc + (v.monto || 0), 0);
    const pagados = vencimientos.filter((v) => Boolean(v.pago));
    const pagadoMonto = pagados.reduce((acc, v) => acc + (v.monto || 0), 0);
    const pendienteMonto = total - pagadoMonto;
    const vencidos = vencimientos.filter((v) => obtenerEstadoVencimiento(v).label === 'Vencido');
    const pct = total > 0 ? Math.round((pagadoMonto / total) * 100) : 0;
    const desde = buscarVencimientoPayload.desde;
    const hasta = buscarVencimientoPayload.hasta;
    const rango =
      desde && hasta
        ? `${new Date(desde).toLocaleDateString('es-AR', { timeZone: 'UTC' })} al ${new Date(hasta).toLocaleDateString('es-AR', { timeZone: 'UTC' })}`
        : undefined;
    return [
      { label: 'Total del período', value: formatARS(total), delta: rango ? { text: rango } : undefined },
      {
        label: 'Pagado',
        value: formatARS(pagadoMonto),
        tone: 'success',
        delta: { text: `${pagados.length} de ${vencimientos.length}` },
      },
      {
        label: 'Pendiente',
        value: formatARS(pendienteMonto),
        delta: { text: `${vencimientos.length - pagados.length} vencimientos` },
      },
      {
        label: 'Vencidos',
        value: String(vencidos.length),
        tone: vencidos.length > 0 ? 'danger' : 'default',
        delta:
          vencidos.length > 0
            ? { text: `${vencidos[0].subcategoria.descripcion}${vencidos.length > 1 ? ` +${vencidos.length - 1}` : ''}`, tone: 'danger' }
            : { text: 'Sin vencidos' },
      },
      {
        wide: true,
        meter: { value: pct, tone: 'accent', legend: { left: `${pct}% pagado del período`, pct: `${pct}%` } },
      },
    ];
  }, [vencimientos, buscarVencimientoPayload]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, overflow: 'hidden' }}>
      <PageHeader crumbs={[{ label: 'Finanzas', href: '/finanzas' }, { label: 'Vencimientos' }]} />

      <FilterComponent tiposDeVencimientos={tiposDeVencimientos} onBuscar={handleBuscarVencimientos} />

      <StatsCluster items={stats} />

      <VencimientosGrilla
        vencimientos={vencimientos}
        comprobantesPorVencimiento={comprobantesPorVencimiento}
        isLoading={isLoading}
        onEdit={handleEditarMovimiento}
        onDelete={handleEliminarVencimiento}
        onDeleteMany={handleEliminarVarios}
        onAdd={handleAgregarVencimiento}
        onCopy={handleCopyVencimientosClicked}
        onCopiarDelMesAnterior={handleCopiarDelMesAnterior}
        onCopyNextMonth={handleCopiarAlMesSiguiente}
        onNotificarError={notificarError}
        fechaDesde={buscarVencimientoPayload.desde}
        fechaHasta={buscarVencimientoPayload.hasta}
      />

      {showAgregarEditarModal ? (
        <AgregarEditarModal
          tiposDeVencimiento={tiposDeVencimientos}
          onClose={toggleOpenAgregarEditar}
          onGuardar={handleGuardarVencimiento}
          onNotificarError={notificarError}
          onComprobanteEliminado={handleComprobanteEliminado}
          maxUploadBytes={maxUploadBytes}
          open={showAgregarEditarModal}
          vencimiento={vencimientoAEditar}
          comprobantesCargados={vencimientoAEditar?.id ? comprobantesPorVencimiento[vencimientoAEditar.id] || [] : []}
          pagos={posiblesPagos}
          fechaInicial={fechaInicialNuevoVencimiento}
        />
      ) : null}
      {showCopiarModal ? (
        <CopiarModal
          open={showCopiarModal}
          onCopiar={handleCopiarVencimientos}
          onClose={() => setShowCopiarModal(false)}
          fechaInicial={fechaCopiaInicial}
          cantidad={vencimientosACopiar.length}
        />
      ) : null}
      <ConfirmDeleteModal
        open={Boolean(confirmacionEliminar)}
        description={
          confirmacionEliminar && confirmacionEliminar.length > 1
            ? `${confirmacionEliminar.length} vencimientos`
            : 'este vencimiento'
        }
        handleDelete={confirmarEliminacion}
        handleCancel={() => setConfirmacionEliminar(null)}
      />
      <Notificacion configuracionProp={configNotificacion} />
    </Box>
  );
};

export default Vencimientos;
