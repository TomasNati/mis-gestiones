export type EstadoPresupuesto = 'dentro' | 'cerca' | 'marginal' | 'levemente-pasado' | 'pasado' | 'muy-pasado';

export const MARGINAL_THRESHOLD = 20000;

export const statusOf = (estimado: number, real: number): EstadoPresupuesto | null => {
  if (!estimado && !real) return null;
  if (estimado < MARGINAL_THRESHOLD && real < MARGINAL_THRESHOLD) return 'marginal';
  if (!estimado) return null;
  const ratio = real / estimado;
  if (ratio > 1 && ratio < 1.05) return 'levemente-pasado';
  if (ratio > 1.15) return 'muy-pasado';
  if (ratio > 1) return 'pasado';
  if (ratio >= 0.85) return 'cerca';
  return 'dentro';
};
