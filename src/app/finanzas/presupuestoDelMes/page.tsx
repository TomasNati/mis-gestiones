'use client';

import { obtenerGastosEstimadosPorAnio } from '@/lib/orm/data';
import { Box, Breadcrumbs, Link, Typography } from '@mui/material';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { GastoEstimadoAnualUI, months } from '@/lib/definitions';
import { SeleccionadorPeriodo } from '@/components/comun/SeleccionadorPeriodo';
import { AnioConMeses } from '@/components/comun/seleccionadorPeriodoHelper';
import { SonIguales, transformNumberToCurrenty, exportarGastosEstimados } from '@/lib/helpers';
import {
  GastosEstimadosDelMesGrillaMRT,
  PresupuestoFilters,
  EstadoPresupuesto,
  getMontoMes,
  getStatusForMonth,
} from '@/components/presupuesto/GastosEstimadosDelMesGrillaMRT';
import { ConfiguracionNotificacion, Notificacion } from '@/components/Notificacion';
import UndoIcon from '@mui/icons-material/Undo';
import DownloadIcon from '@mui/icons-material/Download';
import SaveIcon from '@mui/icons-material/Save';
import TuneIcon from '@mui/icons-material/Tune';
import FilterAltOutlinedIcon from '@mui/icons-material/FilterAltOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CloseIcon from '@mui/icons-material/Close';

const today = new Date();
const tenMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 10, today.getDate());
const anioInicial = tenMonthsAgo.getFullYear();
const mesInicial = tenMonthsAgo.getMonth();

type StatsMonth = { mes: string; anio: number; key: string };
const buildStatsKey = (anio: number, mes: string) => `${anio}-${mes}`;
const formatCurrency = (n: number) => transformNumberToCurrenty(Math.round(n)) ?? '—';

const estadoLabel: Record<EstadoPresupuesto, string> = {
  dentro: 'Dentro',
  cerca: 'Cerca del límite ≥ 85 %',
  pasado: 'Pasado ≤ 15 %',
  'muy-pasado': 'Muy pasado',
};

const estadoColor: Record<EstadoPresupuesto, string> = {
  dentro: 'var(--success)',
  cerca: 'var(--attention)',
  pasado: 'var(--danger)',
  'muy-pasado': 'var(--done)',
};

const actionBtnSx = (primary: boolean, disabled: boolean) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 0.75,
  height: 32,
  px: 1.25,
  borderRadius: '6px',
  border: primary ? '1px solid var(--accent-emphasis)' : '1px solid var(--border-soft)',
  bgcolor: primary ? 'var(--accent-emphasis)' : 'transparent',
  color: primary ? '#fff' : disabled ? 'var(--text-tertiary)' : 'var(--text-secondary)',
  fontSize: 12.5,
  fontFamily: 'var(--font-body)',
  fontWeight: 500,
  cursor: disabled ? 'default' : 'pointer',
  opacity: disabled ? 0.55 : 1,
  '&:hover': disabled
    ? {}
    : {
        bgcolor: primary ? 'var(--accent)' : 'var(--bg-row-hover)',
        color: primary ? '#fff' : 'var(--text-primary)',
      },
});

const StatCard = ({
  label,
  value,
  delta,
  valueColor,
}: {
  label: string;
  value: string;
  delta: React.ReactNode;
  valueColor?: string;
}) => (
  <Box sx={{ px: 2, py: 0.5, borderRight: '1px solid var(--border-muted)' }}>
    <Box sx={{ fontSize: 11, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em', mb: 0.75 }}>
      {label}
    </Box>
    <Box
      sx={{
        fontSize: 24,
        fontWeight: 600,
        color: valueColor || 'var(--text-primary)',
        fontFamily: 'var(--font-display)',
        lineHeight: 1.15,
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {value}
    </Box>
    <Box sx={{ fontSize: 12, color: 'var(--text-tertiary)', mt: 0.75 }}>{delta}</Box>
  </Box>
);

const PresupuestoDelMes = () => {
  const [cambiosPendientes, setCambiosPendientes] = useState(0);
  const [aniosYMesesAMostrar, setAniosYMesesAMostrar] = useState<AnioConMeses[]>([]);
  const [mesesElegidos, setMesesElegidos] = useState<string[]>([]);
  const [gastosEstimados, setGastosEstimados] = useState<GastoEstimadoAnualUI[]>([]);
  const [rowsActuales, setRowsActuales] = useState<GastoEstimadoAnualUI[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [incluirInactivos, setIncluirInactivos] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [statsMonthKeyUser, setStatsMonthKeyUser] = useState<string>('');
  const [filters, setFilters] = useState<PresupuestoFilters>({ vista: 'ambos', estados: [], texto: '' });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [gridActions, setGridActions] = useState<{ save: () => Promise<void>; discard: () => void; isSaving: boolean } | null>(
    null
  );
  const [toast, setToast] = useState<{ open: boolean; msg: string; sub?: string }>({ open: false, msg: '' });
  const [configNotificacion, setConfigNotificacion] = useState<ConfiguracionNotificacion>({
    open: false,
    severity: 'error',
    mensaje: '',
  });

  const onAnioConMesesElegidos = async (
    mesesElegidosNuevos: string[],
    aniosYMesesAMostrarNuevos: AnioConMeses[],
    incluirInactivosVal: boolean
  ) => {
    if (!aniosYMesesAMostrarNuevos.length) {
      setAniosYMesesAMostrar([]);
      setMesesElegidos([]);
      setGastosEstimados([]);
      setRowsActuales([]);
      setStatsMonthKeyUser('');
      return;
    }
    if (!SonIguales(aniosYMesesAMostrarNuevos, aniosYMesesAMostrar) || incluirInactivosVal !== incluirInactivos) {
      const primer = aniosYMesesAMostrarNuevos[0];
      const ultimo = aniosYMesesAMostrarNuevos[1] || aniosYMesesAMostrarNuevos[0];
      const ultimoMes = ultimo.meses[ultimo.meses.length - 1];
      const fechaDesde = new Date(primer.anio, months.indexOf(primer.meses[0]));
      const fechaHasta = new Date(ultimo.anio, months.indexOf(ultimoMes));
      setIsLoading(true);
      try {
        const data = await obtenerGastosEstimadosPorAnio(fechaDesde, fechaHasta, incluirInactivosVal);
        const colapsadas = ['Viajes - Total mensual', 'Other - Total mensual'];
        data.filter((g) => colapsadas.includes(g.descripcion)).forEach((g) => (g.colapsado = true));
        setGastosEstimados(data);
        setRowsActuales(data);
      } catch {
        setConfigNotificacion({ open: true, severity: 'error', mensaje: 'No se pudo cargar el presupuesto.' });
      } finally {
        setIsLoading(false);
      }
      setAniosYMesesAMostrar(aniosYMesesAMostrarNuevos);
    }
    const todos = aniosYMesesAMostrarNuevos.flatMap(({ meses }) => meses);
    setMesesElegidos([...mesesElegidosNuevos].sort((a, b) => todos.indexOf(a) - todos.indexOf(b)));
  };

  const handleIncluirInactivos = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const checked = event.target.checked;
    setIncluirInactivos(checked);
    await onAnioConMesesElegidos(mesesElegidos, aniosYMesesAMostrar, checked);
  };

  const handlePeriodoChanged = async (mesesSel: string[], anios: AnioConMeses[]) => {
    await onAnioConMesesElegidos(mesesSel, anios, incluirInactivos);
  };

  const statsMonths: StatsMonth[] = useMemo(() => {
    const res: StatsMonth[] = [];
    for (const { anio, meses } of aniosYMesesAMostrar) {
      for (const mes of meses) {
        if (mesesElegidos.includes(mes)) res.push({ mes, anio, key: buildStatsKey(anio, mes) });
      }
    }
    return res;
  }, [aniosYMesesAMostrar, mesesElegidos]);

  const statsMonthKey = useMemo(() => {
    if (!statsMonths.length) return '';
    if (statsMonths.some((m) => m.key === statsMonthKeyUser)) return statsMonthKeyUser;
    return statsMonths[0].key;
  }, [statsMonths, statsMonthKeyUser]);

  const statsMonth = statsMonths.find((m) => m.key === statsMonthKey) || null;

  const stats = useMemo(() => {
    if (!statsMonth) return null;
    const mes = statsMonth.mes;
    const cats = rowsActuales.filter((r) => !!r.dbId?.startsWith('categoria'));
    const subcats = rowsActuales.filter((r) => !r.dbId?.startsWith('categoria'));
    const presupuesto = cats.reduce((acc, r) => acc + getMontoMes(r, mes, 'estimado'), 0);
    const real = cats.reduce((acc, r) => acc + getMontoMes(r, mes, 'real'), 0);
    const desvio = real - presupuesto;
    const desvioPct = presupuesto ? (desvio / presupuesto) * 100 : 0;
    const subcatsActivas = subcats.filter((s) => s.activo).length;
    const sobre: { nombre: string; exceso: number; estado: EstadoPresupuesto }[] = [];
    for (const sub of subcats) {
      const est = getMontoMes(sub, mes, 'estimado');
      const rea = getMontoMes(sub, mes, 'real');
      const st = getStatusForMonth(sub, mes);
      if ((st === 'pasado' || st === 'muy-pasado') && rea > est) sobre.push({ nombre: sub.descripcion, exceso: rea - est, estado: st });
    }
    sobre.sort((a, b) => b.exceso - a.exceso);
    const poco = sobre.filter((x) => x.estado === 'pasado').length;
    const mucho = sobre.filter((x) => x.estado === 'muy-pasado').length;
    const pctUsado = presupuesto ? (real / presupuesto) * 100 : 0;
    const mesIndex = months.indexOf(mes);
    const now = new Date();
    let pctMes = 100;
    if (statsMonth.anio === now.getFullYear() && mesIndex === now.getMonth()) {
      const dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      pctMes = (now.getDate() / dim) * 100;
    } else if (statsMonth.anio > now.getFullYear() || (statsMonth.anio === now.getFullYear() && mesIndex > now.getMonth())) {
      pctMes = 0;
    }
    return { presupuesto, real, desvio, desvioPct, subcatsActivas, sobre, poco, mucho, pctUsado, pctMes, mes, anio: statsMonth.anio };
  }, [rowsActuales, statsMonth]);

  const sumaParcial = useMemo(() => {
    if (!statsMonth) return 0;
    return rowsActuales
      .filter((r) => selectedIds.includes(r.id) && !r.dbId?.startsWith('categoria'))
      .reduce((acc, r) => acc + getMontoMes(r, statsMonth.mes, 'estimado'), 0);
  }, [rowsActuales, selectedIds, statsMonth]);

  const totalSuma = useMemo(() => {
    if (!statsMonth) return 0;
    return rowsActuales
      .filter((r) => !!r.dbId?.startsWith('categoria'))
      .reduce((acc, r) => acc + getMontoMes(r, statsMonth.mes, 'estimado'), 0);
  }, [rowsActuales, statsMonth]);

  const onGuardar = async () => {
    if (!gridActions) return;
    try {
      await gridActions.save();
      setToast({ open: true, msg: `Presupuesto guardado · ${cambiosPendientes} cambio${cambiosPendientes === 1 ? '' : 's'}`, sub: statsMonth?.mes?.toLowerCase() });
      setCambiosPendientes(0);
    } catch {
      setConfigNotificacion({ open: true, severity: 'error', mensaje: 'No se pudo guardar el presupuesto.' });
    }
  };

  const onDescartar = () => {
    gridActions?.discard();
    setCambiosPendientes(0);
  };

  const onExportar = () => {
    const sel = rowsActuales.filter((r) => selectedIds.includes(r.id));
    exportarGastosEstimados(sel.length ? sel : rowsActuales, mesesElegidos);
  };

  const onRegisterActions = useCallback((actions: { save: () => Promise<void>; discard: () => void; isSaving: boolean }) => {
    setGridActions(actions);
  }, []);

  const onSaveSuccess = useCallback((rows: GastoEstimadoAnualUI[], savedCount: number) => {
    setGastosEstimados(rows);
    setRowsActuales(rows);
    setToast({ open: true, msg: 'Cambios guardados', sub: `${savedCount} ítem(s)` });
  }, []);

  const activeFilterCount = (filters.vista !== 'ambos' ? 1 : 0) + filters.estados.length;
  const hayMeses = mesesElegidos.length > 0;
  const meterState = !stats ? '' : stats.pctUsado > 100 ? 'danger' : stats.pctUsado > 90 || (stats.pctMes > 0 && stats.pctUsado > stats.pctMes + 10) ? 'warn' : '';

  const toggleEstado = (e: EstadoPresupuesto) => {
    setFilters((f) => ({ ...f, estados: f.estados.includes(e) ? f.estados.filter((x) => x !== e) : [...f.estados, e] }));
  };

  return (
    <Box sx={{ minHeight: '100%' }}>
      <Box sx={{ px: 'var(--gutter)', pt: 2, pb: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, borderBottom: '1px solid var(--border-soft)' }}>
        <Breadcrumbs aria-label="breadcrumb" sx={{ fontSize: 12, color: 'var(--text-tertiary)', '& a': { color: 'var(--text-secondary)', textDecoration: 'none' } }}>
          <Link underline="hover" color="inherit" href="/finanzas">Finanzas</Link>
          <Typography sx={{ fontSize: 12, color: 'var(--text-primary)' }}>Presupuesto del mes</Typography>
        </Breadcrumbs>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Box component="button" type="button" onClick={onDescartar} disabled={cambiosPendientes === 0} sx={actionBtnSx(false, cambiosPendientes === 0)}>
            <UndoIcon sx={{ fontSize: 16 }} /> Descartar
          </Box>
          <Box component="button" type="button" onClick={onExportar} sx={actionBtnSx(false, false)}>
            <DownloadIcon sx={{ fontSize: 16 }} /> Exportar
          </Box>
          <Box component="button" type="button" onClick={onGuardar} disabled={cambiosPendientes === 0 || !!gridActions?.isSaving} sx={actionBtnSx(true, cambiosPendientes === 0 || !!gridActions?.isSaving)}>
            <SaveIcon sx={{ fontSize: 16 }} /> Guardar cambios{cambiosPendientes > 0 ? <Box component="span" sx={{ ml: 0.5, bgcolor: 'rgba(255,255,255,0.2)', px: 0.75, borderRadius: '999px', fontSize: 11 }}>{cambiosPendientes}</Box> : null}
          </Box>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid var(--border-soft)', pr: 'var(--gutter)', '& .MuiBox-root:has(+ *), & > :first-of-type': { minWidth: 0 } }}>
        <Box sx={{ flex: 1, minWidth: 0, '& > *': { borderBottom: 'none !important' } }}>
          <SeleccionadorPeriodo anio={anioInicial} mes={months[mesInicial]} onAnioConMesesElegidos={handlePeriodoChanged} disableChangeMonths={cambiosPendientes > 0} />
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pl: 2, flexShrink: 0 }}>
          <Box component="label" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer', whiteSpace: 'nowrap' }}>
            <input type="checkbox" checked={incluirInactivos} onChange={handleIncluirInactivos} style={{ accentColor: 'var(--accent)' }} /> Incluir inactivos
          </Box>
          <Box sx={{ fontSize: 12, color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>Elegí meses consecutivos</Box>
        </Box>
      </Box>

      {hayMeses ? (
        <>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 'var(--gutter)', pt: 1.5 }}>
            <Box component="label" htmlFor="statsMonth" sx={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>Resumen de</Box>
            <Box component="select" id="statsMonth" value={statsMonthKey || ''} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setStatsMonthKeyUser(e.target.value)} sx={{ height: 28, minWidth: 168, px: 1, fontSize: 12, fontFamily: 'var(--font-body)', color: 'var(--text-primary)', backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-soft)', borderRadius: '6px' }}>
              {statsMonths.map((m) => (<option key={m.key} value={m.key}>{m.mes} {m.anio}</option>))}
            </Box>
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 0, px: 'var(--gutter)', py: 2, borderBottom: '1px solid var(--border-soft)', alignItems: 'stretch' }}>
            {statsMonth ? (
              <>
                <StatCard
                  label={`Presupuesto ${String(statsMonth.mes ?? '').toLowerCase()}`}
                  value={stats ? formatCurrency(stats.presupuesto) : '—'}
                  delta={stats ? `${stats.subcatsActivas} subcategorías activas` : 'Sin mes seleccionado'}
                />
                <StatCard
                  label="Real acumulado"
                  value={stats ? formatCurrency(stats.real) : '—'}
                  valueColor="var(--accent)"
                  delta={(() => {
                    if (!stats || !statsMonth) return '—';
                    const mesStr = String(statsMonth.mes ?? '');
                    const isCurrent = statsMonth.anio === today.getFullYear() && mesStr === months[today.getMonth()];
                    return isCurrent ? `al ${today.getDate()} de ${mesStr.toLowerCase()}` : `en ${mesStr.toLowerCase()}`;
                  })()}
                />
              </>
            ) : (
              <>
                <StatCard label="Presupuesto del mes" value="—" delta="Sin mes seleccionado" />
                <StatCard label="Real acumulado" value="—" valueColor="var(--accent)" delta="—" />
              </>
            )}
            <StatCard label="Desvío" value={stats ? `${stats.desvio > 0 ? '+' : stats.desvio < 0 ? '-' : ''}${formatCurrency(Math.abs(stats.desvio))}` : '—'} delta={stats ? (<Box component="span" sx={{ color: stats.desvio <= 0 ? 'var(--success)' : 'var(--danger)', display: 'inline-flex', alignItems: 'center', gap: 0.5 }}><TrendingDownIcon sx={{ fontSize: 14, transform: stats.desvio > 0 ? 'rotate(180deg)' : 'none' }} /> {Math.abs(stats.desvioPct).toFixed(0)}% {stats.desvio <= 0 ? 'por debajo' : 'por encima'}</Box>) : '—'} />
            <Box sx={{ px: 2, py: 0.5, borderRight: '1px solid var(--border-muted)', position: 'relative', '&:hover .sobre-tooltip, &:focus-within .sobre-tooltip': { display: 'block' } }} tabIndex={0}>
              <Box sx={{ fontSize: 11, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em', mb: 0.75, display: 'flex', alignItems: 'center', gap: 0.5 }}>Sobre presupuesto <InfoOutlinedIcon sx={{ fontSize: 13, color: 'var(--text-tertiary)' }} /></Box>
              <Box sx={{ fontSize: 24, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-display)', lineHeight: 1.15 }}>{stats ? `${stats.sobre.length} subcategorías` : '—'}</Box>
              <Box sx={{ fontSize: 12, color: 'var(--text-tertiary)', mt: 0.75 }}>{stats ? `${stats.poco} por poco · ${stats.mucho} por mucho` : 'Sin mes seleccionado'}</Box>
              {stats && stats.sobre.length > 0 ? (
                <Box className="sobre-tooltip" sx={{ display: 'none', position: 'absolute', top: 'calc(100% + 10px)', left: 0, zIndex: 10, minWidth: 280, p: 1.25, bgcolor: 'var(--bg-overlay)', border: '1px solid var(--border-soft)', borderRadius: '6px', boxShadow: 'var(--shadow-overlay)' }}>
                  <Box sx={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', mb: 1 }}>Ítems sobre presupuesto ({String(statsMonth?.mes ?? '').toLowerCase()})</Box>
                  {stats.sobre.map((s) => (
                    <Box key={s.nombre} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.35, borderTop: '1px solid var(--border-muted)', fontSize: 12 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{s.nombre}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', color: s.estado === 'muy-pasado' ? 'var(--done)' : 'var(--danger)' }}>+{formatCurrency(s.exceso)}</span>
                    </Box>
                  ))}
                  <Box sx={{ mt: 1, fontSize: 11, color: 'var(--text-tertiary)' }}>Exceso = real − estimado.</Box>
                </Box>
              ) : null}
            </Box>
            <Box sx={{ px: 2, py: 0.5, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <Box sx={{ position: 'relative', height: 8, bgcolor: 'var(--bg-emphasis)', borderRadius: 999, overflow: 'visible' }}>
                <Box sx={{ width: `${Math.min(stats?.pctUsado || 0, 100)}%`, height: '100%', bgcolor: meterState === 'danger' ? 'var(--danger)' : meterState === 'warn' ? 'var(--attention)' : 'var(--accent)', borderRadius: 999 }} />
                {stats && stats.pctMes > 0 && stats.pctMes < 100 ? <Box sx={{ position: 'absolute', left: `${stats.pctMes}%`, top: -3, bottom: -3, width: 2, bgcolor: 'var(--text-tertiary)', borderRadius: 2 }} /> : null}
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1, fontSize: 11, color: 'var(--text-tertiary)', gap: 1 }}>
                <span>{stats ? `${Math.round(stats.pctUsado)}% del presupuesto usado · ${Math.round(stats.pctMes)}% del mes transcurrido` : 'Sin mes seleccionado'}</span>
                <span style={{ color: 'var(--text-secondary)' }}>{stats ? `${Math.round(stats.pctUsado)}%` : '—'}</span>
              </Box>
            </Box>
          </Box>

          <Box sx={{ px: 'var(--gutter)', py: 1.25, display: 'flex', alignItems: 'center', gap: 1.25, borderBottom: '1px solid var(--border-soft)', flexWrap: 'wrap' }}>
            <Box sx={{ position: 'relative' }}>
              <Box component="button" type="button" onClick={() => setFiltersOpen((v) => !v)} sx={{ ...actionBtnSx(false, false), height: 30 }}>
                <TuneIcon sx={{ fontSize: 15 }} /> Filtros{activeFilterCount > 0 ? <Box component="span" sx={{ bgcolor: 'var(--accent-soft)', color: 'var(--accent)', px: 0.75, borderRadius: '999px', fontSize: 11 }}>{activeFilterCount}</Box> : null}
                <ExpandMoreIcon sx={{ fontSize: 16, color: 'var(--text-tertiary)' }} />
              </Box>
              {filtersOpen ? (
                <Box sx={{ position: 'absolute', top: 'calc(100% + 6px)', left: 0, zIndex: 20, minWidth: 300, bgcolor: 'var(--bg-overlay)', border: '1px solid var(--border-soft)', borderRadius: '8px', boxShadow: 'var(--shadow-overlay)' }}>
                  <Box sx={{ px: 1.5, py: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-muted)' }}>
                    <Box sx={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Filtros</Box>
                    <Box component="button" type="button" onClick={() => setFilters({ vista: 'ambos', estados: [], texto: '' })} sx={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: 12, cursor: 'pointer' }}>Restablecer</Box>
                  </Box>
                  <Box sx={{ p: 1.5, borderBottom: '1px solid var(--border-muted)' }}>
                    <Box sx={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', mb: 1 }}>Mostrar</Box>
                    {(['ambos', 'estimado', 'real'] as const).map((v) => (
                      <Box key={v} component="label" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: 12.5, color: 'var(--text-secondary)', py: 0.35, cursor: 'pointer' }}>
                        <input type="radio" name="vista-presupuesto" checked={filters.vista === v} onChange={() => setFilters((f) => ({ ...f, vista: v }))} />
                        {v === 'ambos' ? 'Estimado y real' : v === 'estimado' ? 'Solo estimado' : 'Solo real'}
                      </Box>
                    ))}
                  </Box>
                  <Box sx={{ p: 1.5 }}>
                    <Box sx={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', mb: 1 }}>Estado vs. presupuesto</Box>
                    {(['dentro', 'cerca', 'pasado', 'muy-pasado'] as EstadoPresupuesto[]).map((e) => (
                      <Box key={e} component="label" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: 12.5, color: 'var(--text-secondary)', py: 0.35, cursor: 'pointer' }}>
                        <input type="checkbox" checked={filters.estados.includes(e)} onChange={() => toggleEstado(e)} />
                        <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, px: 0.75, py: '1px', borderRadius: '999px', border: '1px solid var(--border-soft)', color: estadoColor[e], fontSize: 11 }}>
                          <Box component="span" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'currentColor' }} />{estadoLabel[e]}
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </Box>
              ) : null}
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, height: 30, px: 1, border: '1px solid var(--border-soft)', borderRadius: '6px', bgcolor: 'var(--bg-inset)', minWidth: 260 }}>
              <FilterAltOutlinedIcon sx={{ fontSize: 15, color: 'var(--text-tertiary)' }} />
              <input value={filters.texto} onChange={(e) => setFilters((f) => ({ ...f, texto: e.target.value }))} placeholder="Filtrar categoría o subcategoría…" style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', color: 'var(--text-primary)', fontSize: 12, fontFamily: 'var(--font-body)' }} />
            </Box>

            <Box sx={{ flex: 1 }} />
            <Box sx={{ fontSize: 12, color: 'var(--text-secondary)' }}>Suma parcial <Box component="span" sx={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{formatCurrency(sumaParcial)}</Box></Box>
          </Box>

          <Box sx={{ px: 0 }}>
            <GastosEstimadosDelMesGrillaMRT
              key={`${aniosYMesesAMostrar.map((a) => `${a.anio}:${a.meses.join('-')}`).join('|')}:${incluirInactivos}`}
              gastos={gastosEstimados}
              aniosYMesesAMostrar={aniosYMesesAMostrar}
              mesesElegidos={mesesElegidos}
              mesActualNombre={months[today.getMonth()]}
              isLoading={isLoading}
              filters={filters}
              onDirtyChange={setCambiosPendientes}
              onRegisterActions={onRegisterActions}
              onRowsChange={setRowsActuales}
              onSelectionChange={setSelectedIds}
              onSaveSuccess={onSaveSuccess}
            />
          </Box>

          <Box sx={{ px: 'var(--gutter)', py: 1.25, display: 'flex', justifyContent: 'space-between', gap: 2, fontSize: 12, color: 'var(--text-tertiary)', borderTop: '1px solid var(--border-soft)' }}>
            <span>{rowsActuales.filter((r) => !r.dbId?.startsWith('categoria')).length} subcategorías · {!incluirInactivos ? 'inactivas ocultas' : 'incluye inactivas'} · estimado arriba, real abajo · doble clic en una celda para editar</span>
            <span>Suma total <Box component="span" sx={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{formatCurrency(totalSuma)}</Box></span>
          </Box>
        </>
      ) : (
        <Box sx={{ px: 'var(--gutter)', py: 5 }}>
          <Box sx={{ maxWidth: 520, mx: 'auto', textAlign: 'center', py: 6, border: '1px solid var(--border-soft)', borderRadius: '8px', bgcolor: 'var(--bg-panel)' }}>
            <CalendarMonthIcon sx={{ fontSize: 28, color: 'var(--text-tertiary)' }} />
            <Typography sx={{ mt: 1.5, fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}>Elegí uno o más meses</Typography>
            <Typography sx={{ mt: 0.75, fontSize: 13, color: 'var(--text-secondary)' }}>Seleccioná meses consecutivos en la barra de arriba para ver y editar el presupuesto.</Typography>
            <Box component="button" type="button" onClick={() => handlePeriodoChanged([months[today.getMonth()]], [{ anio: today.getFullYear(), meses: [months[today.getMonth()]] }])} sx={{ mt: 2, display: 'inline-flex', alignItems: 'center', gap: 0.75, height: 30, px: 1.25, borderRadius: '6px', border: '1px solid var(--border-soft)', bgcolor: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12.5 }}>
              <CalendarMonthIcon sx={{ fontSize: 15 }} /> Ir al mes actual
            </Box>
          </Box>
        </Box>
      )}

      {toast.open ? (
        <Box role="status" sx={{ position: 'fixed', right: 20, bottom: 20, zIndex: 1300, display: 'flex', alignItems: 'center', gap: 1, px: 1.5, py: 1.25, bgcolor: 'var(--bg-overlay)', border: '1px solid var(--border-soft)', borderLeft: '3px solid var(--success)', borderRadius: '8px', boxShadow: 'var(--shadow-overlay)', minWidth: 280 }}>
          <CheckCircleOutlineIcon sx={{ fontSize: 18, color: 'var(--success)' }} />
          <Box sx={{ fontSize: 13, color: 'var(--text-primary)' }}>{toast.msg}{toast.sub ? <Box component="span" sx={{ color: 'var(--text-tertiary)', fontSize: 12, ml: 0.75 }}>{toast.sub}</Box> : null}</Box>
          <Box component="button" type="button" onClick={() => setToast((t) => ({ ...t, open: false }))} sx={{ ml: 'auto', background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', display: 'flex' }}><CloseIcon sx={{ fontSize: 16 }} /></Box>
        </Box>
      ) : null}

      <Notificacion configuracionProp={configNotificacion} />
    </Box>
  );
};

export default PresupuestoDelMes;
