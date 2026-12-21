import { describe, expect, it } from 'vitest';
import { statusOf } from '../gastosEstimadosDelMes';

describe('statusOf - umbrales por ratio', () => {
  it('devuelve dentro por debajo del 85% del estimado', () => {
    expect(statusOf(50000, 40000)).toBe('dentro');
  });

  it('devuelve cerca desde el 85% del estimado', () => {
    expect(statusOf(50000, 42500)).toBe('cerca');
    expect(statusOf(50000, 50000)).toBe('cerca');
  });

  it('devuelve pasado cuando supera el estimado sin pasar el 15%', () => {
    expect(statusOf(50000, 55000)).toBe('pasado');
    expect(statusOf(50000, 57500)).toBe('pasado');
  });

  it('devuelve muy-pasado cuando supera el estimado en más del 15%', () => {
    expect(statusOf(50000, 57501)).toBe('muy-pasado');
  });
});
