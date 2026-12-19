import { describe, expect, it } from 'vitest';
import { statusOf } from '../gastosEstimadosDelMes';

describe('statusOf - marginal', () => {
  it('marca marginal cuando estimado y real son menores a 20.000', () => {
    expect(statusOf(10000, 12000)).toBe('marginal');
  });

  it('no marca marginal cuando el estimado llega a 20.000', () => {
    expect(statusOf(20000, 12000)).toBe('dentro');
  });

  it('no marca marginal cuando el real llega a 20.000', () => {
    expect(statusOf(12000, 20000)).toBe('muy-pasado');
  });

  it('no marca marginal cuando ambos llegan a 20.000', () => {
    expect(statusOf(20000, 20000)).toBe('cerca');
  });
});
