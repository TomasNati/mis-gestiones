import Mexp from 'math-expression-evaluator';

const mexp = new Mexp();

const evaluarFormula = (formula: string): number | undefined => {
  if (!formula.trim()) {
    return undefined;
  }
  try {
    const resultado = Number(mexp.eval(formula));
    return Number.isFinite(resultado) ? resultado : undefined;
  } catch {
    return undefined;
  }
};

const separarTerminos = (formula: string): string[] => {
  const terminos: string[] = [];
  let actual = '';
  let profundidad = 0;

  for (const caracter of formula) {
    if (caracter === '(') profundidad++;
    if (caracter === ')') profundidad--;
    const cierraTermino = profundidad === 0 && /[+-]/.test(caracter) && /[\d.)]\s*$/.test(actual);
    if (cierraTermino) {
      terminos.push(actual.trim());
      actual = '';
    }
    actual += caracter;
  }

  return [...terminos, actual.trim()].filter(Boolean);
};

const describirTermino = (termino: string): string => {
  const resultado = /[*/^(]/.test(termino) ? evaluarFormula(termino) : undefined;
  return resultado === undefined ? termino : `${termino} = ${resultado}`;
};

const obtenerParciales = (formula: string): string => separarTerminos(formula).map(describirTermino).join('\n');

export { evaluarFormula, obtenerParciales };
