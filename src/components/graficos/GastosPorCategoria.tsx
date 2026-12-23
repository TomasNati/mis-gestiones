'use client';

import { useEffect, useState } from 'react';
import { Box, Divider, Tooltip, Typography } from '@mui/material';
import { MovimientoGastoGrilla } from '@/lib/definitions';
import { transformNumberToCurrenty } from '@/lib/helpers';

type SubcatTotal = { nombre: string; total: number };
type CategoriaGrupo = { nombre: string; total: number; items: SubcatTotal[] };
type CategoriaTotal = { name: string; value: number; grupos: CategoriaGrupo[]; muted?: boolean };

const formatMoney = (n: number) => `$ ${transformNumberToCurrenty(Math.round(n), 0)}`;

const SubcategoriasTooltip = ({ grupos, title }: { grupos: CategoriaGrupo[]; title: string }) => (
  <Box sx={{ px: 0.25, py: 0.25, minWidth: 220 }}>
    <Box sx={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', mb: 0.75 }}>{title}</Box>
    {grupos.map((grupo, index) => (
      <Box key={grupo.nombre}>
        {index > 0 ? <Divider sx={{ borderColor: 'var(--border-soft)', my: 0.75 }} /> : null}
        {grupos.length > 1 ? (
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 2,
              fontSize: 11,
              lineHeight: 1.7,
              mb: 0.25,
            }}
          >
            <Box component="span" sx={{ color: 'var(--text-primary)', fontWeight: 600 }}>
              {grupo.nombre}
            </Box>
            <Box component="span" sx={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
              {formatMoney(grupo.total)}
            </Box>
          </Box>
        ) : null}
        {grupo.items.map((s) => (
          <Box
            key={`${grupo.nombre}-${s.nombre}`}
            sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, fontSize: 11.5, lineHeight: 1.7 }}
          >
            <Box component="span" sx={{ color: 'var(--text-secondary)', pl: grupos.length > 1 ? 1 : 0 }}>
              {s.nombre}
            </Box>
            <Box component="span" sx={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
              {formatMoney(s.total)}
            </Box>
          </Box>
        ))}
      </Box>
    ))}
  </Box>
);

export const GastosPorCategoria = ({ movimientos }: { movimientos: MovimientoGastoGrilla[] }) => {
  const [openName, setOpenName] = useState<string | null>(null);

  useEffect(() => {
    if (!openName) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        setOpenName(null);
        return;
      }
      if (target.closest('[data-categoria-tooltip-anchor="true"]')) return;
      if (target.closest('.MuiTooltip-popper')) return;
      setOpenName(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [openName]);

  const porCategoria = new Map<string, { total: number; subcategorias: Map<string, number> }>();

  for (const m of movimientos) {
    const categoria = m.categoria?.nombre || 'Sin categoría';
    const subcategoria = m.concepto?.nombre || '(sin subcategoría)';
    const monto = m.monto || 0;
    const actual = porCategoria.get(categoria) || { total: 0, subcategorias: new Map<string, number>() };
    actual.total += monto;
    actual.subcategorias.set(subcategoria, (actual.subcategorias.get(subcategoria) || 0) + monto);
    porCategoria.set(categoria, actual);
  }

  const categorias: CategoriaTotal[] = Array.from(porCategoria.entries())
    .map(([name, data]) => {
      const items = Array.from(data.subcategorias.entries())
        .map(([nombre, total]) => ({ nombre, total }))
        .sort((a, b) => b.total - a.total);
      return {
        name,
        value: data.total,
        grupos: [{ nombre: name, total: data.total, items }],
      };
    })
    .sort((a, b) => b.value - a.value);

  const top = categorias.slice(0, 5);
  const resto = categorias.slice(5);
  const items: CategoriaTotal[] = [...top];
  if (resto.length > 0) {
    items.push({
      name: `Otras (${resto.length})`,
      value: resto.reduce((acc, c) => acc + c.value, 0),
      grupos: resto
        .map((c) => ({
          nombre: c.name,
          total: c.value,
          items: c.grupos[0]?.items || [],
        }))
        .sort((a, b) => b.total - a.total),
      muted: true,
    });
  }

  const total = items.reduce((acc, i) => acc + i.value, 0) || 1;
  const max = items[0]?.value || 1;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {items.map((item) => {
        const isOtras = !!item.muted;
        const isOpen = openName === item.name;
        return (
          <Box
            key={item.name}
            sx={{
              display: 'grid',
              gridTemplateColumns: '96px 1fr 84px',
              alignItems: 'center',
              gap: '10px',
              fontSize: '12.5px',
            }}
          >
            <Box
              sx={{
                color: item.muted ? 'var(--text-tertiary)' : 'var(--text-secondary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {item.name}
            </Box>
            <Tooltip
              arrow
              placement="right-start"
              open={isOtras ? isOpen : undefined}
              disableFocusListener={isOtras}
              disableHoverListener={isOtras}
              disableTouchListener={isOtras}
              slotProps={{
                tooltip: {
                  sx: {
                    bgcolor: 'var(--bg-surface, #1c2128)',
                    border: '1px solid var(--border-soft)',
                    color: 'var(--text-primary)',
                    boxShadow: 'var(--shadow-modal, 0 8px 24px rgba(0,0,0,0.4))',
                    maxWidth: 340,
                    maxHeight: 320,
                    overflowY: 'auto',
                  },
                },
                arrow: { sx: { color: 'var(--bg-surface, #1c2128)' } },
                popper: {
                  modifiers: [
                    { name: 'flip', options: { fallbackPlacements: ['left-start', 'bottom-start', 'top-start'] } },
                    { name: 'preventOverflow', options: { padding: 8 } },
                  ],
                },
              }}
              title={<SubcategoriasTooltip title={item.name} grupos={item.grupos} />}
            >
              <Box
                data-categoria-tooltip-anchor={isOtras ? 'true' : undefined}
                onClick={isOtras ? () => setOpenName((prev) => (prev === item.name ? null : item.name)) : undefined}
                sx={{
                  height: 14,
                  backgroundColor: 'var(--bg-elevated)',
                  borderRadius: '3px',
                  overflow: 'hidden',
                  cursor: isOtras ? 'pointer' : 'default',
                }}
              >
                <Box
                  sx={{
                    height: '100%',
                    width: `${(item.value / max) * 100}%`,
                    backgroundColor: item.muted ? 'var(--series-muted)' : 'var(--accent)',
                    borderRadius: '0 3px 3px 0',
                  }}
                />
              </Box>
            </Tooltip>
            <Box
              sx={{
                fontFamily: 'var(--font-mono)',
                fontVariantNumeric: 'tabular-nums',
                color: 'var(--text-primary)',
                textAlign: 'right',
                whiteSpace: 'nowrap',
              }}
            >
              {transformNumberToCurrenty(item.value, 0)}
              <Box component="small" sx={{ color: 'var(--text-tertiary)', ml: '4px', fontSize: '11px' }}>
                {Math.round((item.value / total) * 100)}%
              </Box>
            </Box>
          </Box>
        );
      })}
      {items.length === 0 ? (
        <Typography sx={{ fontSize: 12.5, color: 'var(--text-tertiary)' }}>Sin movimientos</Typography>
      ) : null}
    </Box>
  );
};
