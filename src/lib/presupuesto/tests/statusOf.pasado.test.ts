import { describe, expect, it } from 'vitest';
import { statusOf } from '../gastosEstimadosDelMes';

describe('statusOf - pasado entre 5% y 15%', () => {
  it('marca pasado apenas llega al 5%', () => {
    expect(statusOf(50000, 52500)).toBe('pasado');
  });

  it('marca pasado en el medio del rango', () => {
    expect(statusOf(50000, 55000)).toBe('pasado');
  });

  it('marca pasado hasta el 15% inclusive', () => {
    expect(statusOf(50000, 57500)).toBe('pasado');
  });

  it('no marca pasado por debajo del 5%', () => {
    expect(statusOf(50000, 52499)).toBe('levemente-pasado');
  });

  it('no marca pasado por encima del 15%', () => {
    expect(statusOf(50000, 57501)).toBe('muy-pasado');
  });
});
