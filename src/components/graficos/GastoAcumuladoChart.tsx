'use client';

import { Box } from '@mui/material';
import { MovimientoGastoGrilla } from '@/lib/definitions';
import { obtenerDiasEnElMes, transformNumberToCurrenty } from '@/lib/helpers';

interface Props {
  movimientos: MovimientoGastoGrilla[];
  totalEstimado: number;
  anio: number;
  mes: number; // 0-indexed
}

const formatM = (v: number) => {
  if (v === 0) return '0';
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace('.', ',')} M`;
  return `${Math.round(v / 1000)} k`;
};

export const GastoAcumuladoChart = ({ movimientos, totalEstimado, anio, mes }: Props) => {
  const daysInMonth = obtenerDiasEnElMes(new Date(anio, mes, 1));
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === anio && today.getMonth() === mes;
  const currentDay = isCurrentMonth ? today.getDate() : Math.min(daysInMonth, daysInMonth);

  const byDay = new Array<number>(daysInMonth).fill(0);
  for (const m of movimientos) {
    const d = new Date(m.fecha).getUTCDate();
    if (d >= 1 && d <= daysInMonth) byDay[d - 1] += m.monto || 0;
  }

  const cum: number[] = [];
  let acc = 0;
  for (let i = 0; i < daysInMonth; i++) {
    acc += byDay[i];
    cum.push(acc);
  }

  const maxY = Math.max(totalEstimado, ...cum, 1);
  const step = Math.pow(10, Math.floor(Math.log10(maxY || 1)));
  const niceMax = Math.ceil(maxY / step) * step;
  const yMax = Math.max(niceMax, totalEstimado, 1);

  const W = 700;
  const H = 260;
  const m = { t: 18, r: 56, b: 28, l: 52 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const x = (day: number) => m.l + (day / daysInMonth) * iw;
  const y = (v: number) => m.t + ih - (v / yMax) * ih;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((p) => Math.round(yMax * p));
  const xTicks = Array.from({ length: daysInMonth }, (_, i) => i + 1).filter((d) => d === 1 || d % 5 === 0 || d === daysInMonth);

  const areaPoints = [`${x(1).toFixed(1)},${y(0).toFixed(1)}`];
  for (let i = 0; i < currentDay; i++) areaPoints.push(`${x(i + 1).toFixed(1)},${y(cum[i]).toFixed(1)}`);
  areaPoints.push(`${x(currentDay).toFixed(1)},${y(0).toFixed(1)}`);
  const linePoints = Array.from({ length: currentDay }, (_, i) => `${x(i + 1).toFixed(1)},${y(cum[i]).toFixed(1)}`).join(' ');

  const barW = Math.max(2, (iw / daysInMonth) * 0.55);
  const acumuladoHoy = currentDay > 0 ? cum[currentDay - 1] : 0;
  const acumuladoHoyLabel = `$ ${transformNumberToCurrenty(Math.round(acumuladoHoy), 0)}`;

  return (
    <Box sx={{ width: '100%', overflowX: 'auto' }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Gasto acumulado del mes contra el ritmo del presupuesto"
        style={{ width: '100%', height: 260, display: 'block' }}
      >
        <g>
          {yTicks.map((v) => (
            <g key={v}>
              <line x1={m.l} x2={W - m.r} y1={y(v)} y2={y(v)} stroke="var(--border-muted)" strokeDasharray="3 4" />
              <text x={m.l - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--text-tertiary)" fontFamily="var(--font-mono)">
                {formatM(v)}
              </text>
            </g>
          ))}
        </g>
        {/* presupuesto ideal */}
        <line x1={x(0)} y1={y(0)} x2={x(daysInMonth)} y2={y(totalEstimado)} stroke="var(--text-tertiary)" strokeWidth="1.5" strokeDasharray="4 4" />
        <text x={Math.min(W - 4, x(daysInMonth) + 4)} y={Math.max(10, y(totalEstimado) - 4)} fontSize="10.5" fill="var(--text-tertiary)" fontFamily="var(--font-mono)">
          presupuesto
        </text>
        {/* barras diarias */}
        {cum.slice(0, currentDay).map((v, i) => {
          const prev = i === 0 ? 0 : cum[i - 1];
          const daySpend = v - prev;
          const h = Math.max(0, (daySpend / yMax) * ih);
          const day = i + 1;
          return (
            <g key={i}>
              <rect x={x(day) - barW / 2} y={y(0) - h} width={barW} height={h} fill="var(--series-muted)" rx={2}>
                <title>{`Día ${day}: $ ${transformNumberToCurrenty(Math.round(daySpend), 0)}`}</title>
              </rect>
            </g>
          );
        })}
        {/* area + linea acumulada */}
        <polygon points={areaPoints.join(' ')} fill="var(--accent)" opacity={0.1} />
        <polyline points={linePoints} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
          <title>{`Acumulado al día ${currentDay}: ${acumuladoHoyLabel}`}</title>
        </polyline>
        {/* hoy */}
        {isCurrentMonth ? (
          <g>
            <line x1={x(currentDay)} x2={x(currentDay)} y1={m.t} y2={y(0)} stroke="var(--border-strong)" strokeWidth={1} strokeDasharray="3 3" />
            <text x={x(currentDay)} y={H - 4} textAnchor="middle" fontSize="10.5" fill="var(--text-secondary)" fontFamily="var(--font-mono)">
              hoy
            </text>
          </g>
        ) : null}
        {/* punto final + tooltip + valor */}
        {currentDay > 0 ? (
          <g>
            <circle cx={x(currentDay)} cy={y(acumuladoHoy)} r={10} fill="transparent">
              <title>{`Acumulado al día ${currentDay}: ${acumuladoHoyLabel}`}</title>
            </circle>
            <circle cx={x(currentDay)} cy={y(acumuladoHoy)} r={3.5} fill="var(--accent)">
              <title>{`Acumulado al día ${currentDay}: ${acumuladoHoyLabel}`}</title>
            </circle>
            <text
              x={Math.min(x(currentDay) + 8, W - m.r - 2)}
              y={Math.max(m.t + 10, y(acumuladoHoy) - 10)}
              textAnchor={currentDay > daysInMonth * 0.75 ? 'end' : 'start'}
              fontSize="11"
              fill="var(--text-primary)"
              fontFamily="var(--font-mono)"
              fontWeight="500"
            >
              {acumuladoHoyLabel}
              <title>{`Acumulado al día ${currentDay}: ${acumuladoHoyLabel}`}</title>
            </text>
          </g>
        ) : null}
        {/* eje x */}
        {xTicks.map((d) => (
          <text key={d} x={x(d)} y={H - 4} textAnchor="middle" fontSize="10.5" fill="var(--text-tertiary)" fontFamily="var(--font-mono)">
            {d}
          </text>
        ))}
      </svg>
    </Box>
  );
};
