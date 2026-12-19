import { describe, expect, it } from 'vitest';
import { statusOf } from '../gastosEstimadosDelMes';

describe('statusOf - sin datos', () => {
  it('devuelve null cuando estimado y real son cero', () => {
    expect(statusOf(0, 0)).toBeNull();
  });

  it('devuelve null cuando falta el estimado pero hay real', () => {
    expect(statusOf(0, 25000)).toBeNull();
  });

  it('marca marginal cuando solo hay estimado menor a 20.000', () => {
    expect(statusOf(5000, 0)).toBe('marginal');
  });
});
