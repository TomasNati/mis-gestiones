import { describe, expect, it } from 'vitest';
import { statusOf } from '../gastosEstimadosDelMes';

describe('statusOf - levemente pasado', () => {
  it('marca levemente-pasado cuando real supera al estimado en menos del 5%', () => {
    expect(statusOf(50000, 52000)).toBe('levemente-pasado');
    expect(statusOf(50000, 52499)).toBe('levemente-pasado');
  });

  it('no marca levemente-pasado cuando el incremento llega al 5%', () => {
    expect(statusOf(50000, 52500)).toBe('pasado');
  });

  it('no marca levemente-pasado cuando real no supera al estimado', () => {
    expect(statusOf(50000, 50000)).toBe('cerca');
    expect(statusOf(50000, 42499)).toBe('dentro');
  });

  it('mantiene marginal cuando ambos montos son menores a 20.000', () => {
    expect(statusOf(10000, 10400)).toBe('marginal');
  });
});
