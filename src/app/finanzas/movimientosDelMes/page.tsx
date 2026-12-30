'use client';

import { obtenerMovimientosPorFecha, obtenerGastosEstimadosTotalesPorFecha } from '@/lib/orm/data';
import { Box, Button } from '@mui/material';
import { useMemo, useState } from 'react';
import {
  AnioYMes,
  GrupoMovimiento,
  MovimientoGastoGrilla,
  MovimientoUI,
  ResultadoAPI,
  months,
} from '@/lib/definitions';
import { obtenerDiasEnElMes, setDateAsUTC, transformNumberToCurrenty } from '@/lib/helpers';
import { useQuery } from '@tanstack/react-query';
import { MovimientosDelMesGrillaMRT } from '@/components/Movimientos/MovimientosDelMesGrilla';
import { crearMovimientos, actualizarMovimiento } from '@/lib/orm/actions';
import { ConfiguracionNotificacion, Notificacion } from '@/components/Notificacion';
import { SeleccionadorPeriodo } from '@/components/comun/SeleccionadorPeriodo';
import { PageHeader, StatsCluster, ChartPanel } from '@/components/ui';
import type { StatItem } from '@/components/ui';
import { GastoAcumuladoChart } from '@/components/graficos/GastoAcumuladoChart';
import { GastosPorCategoria } from '@/components/graficos/GastosPorCategoria';
import { TipoDePagoChart } from '@/components/graficos/TipoDePagoChart';
import BarChartIcon from '@mui/icons-material/BarChart';
import RefreshIcon from '@mui/icons-material/Refresh';

const formatARS = (n: number) => `$ ${transformNumberToCurrenty(Math.round(n), 0)}`;

const MovimientosDelMes = () => {
  const [anioYMes, setAnioYMes] = useState<AnioYMes>({
    anio: new Date().getFullYear(),
    mes: months[new Date().getMonth()],
  });
  const [configNotificacion, setConfigNotificacion] = useState<ConfiguracionNotificacion>({
    open: false,
    severity: 'success',
    mensaje: '',
  });
  const [mostrandoGraficos, setMostrandoGraficos] = useState(false);

  const mostrarInformacion = !!(anioYMes.anio && anioYMes.mes);
  const mesIndex = months.indexOf(anioYMes.mes);

  const movimientosQuery = useQuery({
    queryKey: ['movimientosDelMes', anioYMes],
    enabled: mostrarInformacion,
    queryFn: async (): Promise<{
      movimientos: MovimientoGastoGrilla[];
      totalMensualEstimado: number;
    }> => {
      const fecha = new Date(anioYMes.anio, months.indexOf(anioYMes.mes), 1);
      const primerDiaDelMesActual = new Date(fecha.getFullYear(), fecha.getMonth(), 1);

      const [movimientos, totalEstimadoParaElMes] = await Promise.all([
        obtenerMovimientosPorFecha(primerDiaDelMesActual),
        obtenerGastosEstimadosTotalesPorFecha(primerDiaDelMesActual),
      ]);

      const movimientosNoCredito = movimientos.filter(
        (movimiento) => movimiento.tipoDeGasto.toString() !== 'Credito',
      );
      const movimientosCredito = movimientos.filter(
        (movimiento) => movimiento.tipoDeGasto.toString() === 'Credito',
      );
      const movimientosOrdenados = [...movimientosNoCredito, ...movimientosCredito];
      movimientosOrdenados.forEach((mov) => {
        mov.fecha = setDateAsUTC(mov.fecha);
      });
      return { movimientos: movimientosOrdenados, totalMensualEstimado: totalEstimadoParaElMes };
    },
  });

  const movimientos = useMemo(() => movimientosQuery.data?.movimientos ?? [], [movimientosQuery.data]);
  const totalMensualEstimado = movimientosQuery.data?.totalMensualEstimado ?? 0;

  const oneMesYAnioChanged = async (mesNuevo: string, anioNuevo: number) => {
    setAnioYMes({ anio: anioNuevo, mes: mesNuevo });
  };

  const onMovimientoActualizado = async (movimiento: MovimientoGastoGrilla): Promise<MovimientoGastoGrilla> => {
    const movimientoUI: MovimientoUI = {
      ...movimiento,
      subcategoriaId: movimiento.concepto.subcategoriaId,
      detalleSubcategoriaId: movimiento.concepto.detalleSubcategoriaId,
      valido: true,
      filaId: 0,
    };
    let resultado: ResultadoAPI;
    if (movimiento.isNew) {
      const resultadoCrear = await crearMovimientos([movimientoUI]);
      if (resultadoCrear.exitoso) {
        movimiento.id = resultadoCrear.idsCreados[0];
      }
      resultado = resultadoCrear;
    } else {
      resultado = await actualizarMovimiento(movimientoUI);
    }

    if (!resultado.exitoso) {
      setConfigNotificacion({
        open: true,
        severity: 'error',
        mensaje: resultado.errores.join('\n'),
      });
    } else {
      setConfigNotificacion({
        open: true,
        severity: 'success',
        mensaje: movimiento.isNew ? 'Movimientos agregados correctamente' : 'Movimiento actualizado correctamente',
      });
    }
    return movimiento;
  };

  const onCrearGrupoMovimientos = async (grupoMovimiento: GrupoMovimiento) => {
    const movimientosUI: MovimientoUI[] = grupoMovimiento.filas.map((mov) => ({
      comentarios: `${grupoMovimiento.establecimiento}${mov.comentario ? ` - ${mov.comentario}` : ''}`,
      monto: mov.monto || 0,
      tipoDeGasto: grupoMovimiento.tipoDePago,
      fecha: new Date(anioYMes.anio, months.indexOf(anioYMes.mes), grupoMovimiento.dia),
      subcategoriaId: mov.concepto?.subcategoriaId || '',
      detalleSubcategoriaId: mov.concepto?.detalleSubcategoriaId,
      isNew: true,
      valido: true,
      filaId: 0,
    }));

    const resultado = await crearMovimientos(movimientosUI);
    if (!resultado.exitoso) {
      setConfigNotificacion({
        open: true,
        severity: 'error',
        mensaje: resultado.errores.join('\n'),
      });
    } else {
      setConfigNotificacion({
        open: true,
        severity: 'success',
        mensaje: 'Movimientos agregados correctamente',
      });
    }

    onRefrescarMovimientos();
  };

  const onMovimientosEliminados = (resultado: ResultadoAPI) => {
    if (!resultado.exitoso) {
      setConfigNotificacion({
        open: true,
        severity: 'error',
        mensaje: resultado.errores.join('\n'),
      });
    } else {
      setConfigNotificacion({
        open: true,
        severity: 'success',
        mensaje: 'Movimientos eliminados correctamente',
      });
    }
  };

  const onRefrescarMovimientos = () => {
    movimientosQuery.refetch();
  };

  const stats = useMemo<StatItem[]>(() => {
    const gastado = movimientos.reduce((acc, mov) => acc + (mov.monto || 0), 0);
    const presupuesto = totalMensualEstimado || 0;
    const pendiente = presupuesto - gastado;
    const diasMes = obtenerDiasEnElMes(new Date(anioYMes.anio, mesIndex, 1));
    const hoy = new Date();
    const esMesActual = hoy.getFullYear() === anioYMes.anio && hoy.getMonth() === mesIndex;
    const diaReferencia = esMesActual ? hoy.getDate() : diasMes;
    const diasRestantes = Math.max(diasMes - diaReferencia, 0);
    const promedioDiario = diaReferencia > 0 ? gastado / diaReferencia : 0;
    const objetivoDiario = diasMes > 0 ? presupuesto / diasMes : 0;
    const pctUsado = presupuesto > 0 ? (gastado / presupuesto) * 100 : 0;
    const pctMes = diasMes > 0 ? (diaReferencia / diasMes) * 100 : 0;
    const diffPts = pctUsado - pctMes;

    return [
      { label: 'Presupuesto', value: formatARS(presupuesto) },
      { label: 'Gastado', value: formatARS(gastado), tone: 'accent' },
      { label: 'Pendiente', value: formatARS(pendiente), delta: { text: `para ${diasRestantes} días restantes` } },
      {
        label: 'Promedio diario',
        value: formatARS(promedioDiario),
        delta: { text: `objetivo ${formatARS(objetivoDiario)}` },
      },
      {
        wide: true,
        meter: {
          value: Math.min(Math.max(pctUsado, 0), 100),
          tone: 'accent',
          legend: {
            left: `${Math.round(pctUsado)}% del presupuesto usado · ${Math.round(pctMes)}% del mes transcurrido`,
            pct: `${diffPts >= 0 ? '+' : ''}${Math.round(diffPts)} pts`,
          },
        },
      },
    ];
  }, [movimientos, totalMensualEstimado, anioYMes.anio, mesIndex]);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        maxWidth: 1500,
        overflow: 'hidden',
      }}
    >
      <Box sx={{ flexShrink: 0 }}>
        <PageHeader
          crumbs={[{ label: 'Finanzas', href: '/finanzas' }, { label: 'Movimientos del mes' }]}
          actions={
            <>
              <Button
                size="small"
                variant={mostrandoGraficos ? 'contained' : 'text'}
                color="inherit"
                startIcon={<BarChartIcon sx={{ fontSize: 16 }} />}
                onClick={() => setMostrandoGraficos((v) => !v)}
                sx={{
                  textTransform: 'none',
                  fontSize: 13,
                  color: mostrandoGraficos ? 'var(--text-primary)' : 'var(--text-secondary)',
                  bgcolor: mostrandoGraficos ? 'var(--bg-row-hover)' : 'transparent',
                  boxShadow: 'none',
                }}
              >
                Gráficos
              </Button>
              <Button
                size="small"
                variant="text"
                color="inherit"
                startIcon={<RefreshIcon sx={{ fontSize: 16 }} />}
                onClick={onRefrescarMovimientos}
                sx={{ textTransform: 'none', fontSize: 13, color: 'var(--text-secondary)' }}
              >
                Refrescar
              </Button>
            </>
          }
        />
      </Box>

      <Box sx={{ flexShrink: 0 }}>
        <SeleccionadorPeriodo
          key={anioYMes.anio}
          anio={anioYMes.anio}
          mes={anioYMes.mes}
          setMesYAnio={oneMesYAnioChanged}
          mesesExclusivos
        />
      </Box>

      {mostrarInformacion && (
        <>
          {mostrandoGraficos && (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.7fr) minmax(0, 1fr) minmax(0, 1fr)' },
                gap: '16px',
                px: 'var(--gutter)',
                py: '16px',
                borderBottom: '1px solid var(--border-soft)',
                flexShrink: 0,
              }}
            >
              <ChartPanel title="Gasto acumulado" hint="Real vs. presupuesto ideal">
                <GastoAcumuladoChart
                  movimientos={movimientos}
                  totalEstimado={totalMensualEstimado}
                  anio={anioYMes.anio}
                  mes={mesIndex}
                />
              </ChartPanel>
              <ChartPanel title="Por categoría" hint="Top del mes">
                <GastosPorCategoria movimientos={movimientos} />
              </ChartPanel>
              <ChartPanel title="Tipo de pago" hint="Distribución del gasto">
                <TipoDePagoChart movimientos={movimientos} />
              </ChartPanel>
            </Box>
          )}

          <Box sx={{ flexShrink: 0 }}>
            <StatsCluster items={stats} />
          </Box>

          <Box sx={{ flex: 1, minHeight: 0, display: 'flex' }}>
            <MovimientosDelMesGrillaMRT
              movimientos={movimientos}
              anio={anioYMes.anio}
              mes={mesIndex}
              totalMensualEstimado={totalMensualEstimado || 0}
              isLoading={movimientosQuery.isFetching}
              onMovimientoActualizado={onMovimientoActualizado}
              onMovimientosEliminados={onMovimientosEliminados}
              onRefrescarMovimientos={onRefrescarMovimientos}
              onCrearGrupoMovimientos={onCrearGrupoMovimientos}
            />
          </Box>
        </>
      )}
      <Notificacion configuracionProp={configNotificacion} />
    </Box>
  );
};

export default MovimientosDelMes;
