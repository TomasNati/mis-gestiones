import { ChangeEvent, KeyboardEvent, useRef, useState } from 'react';
import { ButtonBase, InputAdornment, TextField } from '@mui/material';
import { evaluarFormula, obtenerParciales } from './formula';
import { MontoTooltip } from './MontoTooltip';

interface MontoFormulaProps {
  valorInicial?: number;
  onChange: (value?: number) => void;
  label?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

const botonFormulaSx = {
  width: '24px',
  height: '24px',
  border: '1px solid var(--border-soft)',
  borderRadius: 'var(--radius-sm)',
  backgroundColor: 'transparent',
  color: 'var(--text-secondary)',
  fontFamily: 'var(--font-mono)',
  fontSize: '13.5px',
  '&:hover': { color: 'var(--text-primary)', borderColor: 'var(--border-strong)' },
  '&[aria-pressed="true"]': {
    backgroundColor: 'var(--accent-soft)',
    borderColor: 'var(--accent)',
    color: 'var(--accent)',
  },
};

const evaluarNumero = (texto: string): number | undefined => {
  const numero = Number(texto);
  return texto.trim() && Number.isFinite(numero) ? numero : undefined;
};

const MontoFormula = ({ valorInicial, onChange, label, ariaLabel, disabled = false }: MontoFormulaProps) => {
  const [texto, setTexto] = useState(valorInicial?.toString() ?? '');
  const [modoFormula, setModoFormula] = useState(false);
  const [ultimaFormula, setUltimaFormula] = useState('');
  const [enfocado, setEnfocado] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const valor = modoFormula ? evaluarFormula(texto) : evaluarNumero(texto);
  const editandoFormula = modoFormula && enfocado;
  const textoVisible = modoFormula && !enfocado && valor !== undefined ? valor.toString() : texto;

  const actualizar = (nuevoTexto: string, nuevoModo: boolean) => {
    setTexto(nuevoTexto);
    setModoFormula(nuevoModo);
    onChange(nuevoModo ? evaluarFormula(nuevoTexto) : evaluarNumero(nuevoTexto));
  };

  const alternarModo = () => {
    if (modoFormula) {
      setUltimaFormula(texto);
      actualizar(valor?.toString() ?? '', false);
    } else {
      const recuperaFormula = ultimaFormula !== '' && evaluarFormula(ultimaFormula) === valor;
      actualizar(recuperaFormula ? ultimaFormula : valor === 0 ? '' : texto, true);
    }
    inputRef.current?.focus();
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nuevoTexto = event.target.value;
    const pegaFormula = nuevoTexto.trimStart().startsWith('=');
    actualizar(pegaFormula ? nuevoTexto.trimStart().slice(1) : nuevoTexto, modoFormula || pegaFormula);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === '=') {
      event.preventDefault();
      alternarModo();
    }
  };

  return (
    <MontoTooltip
      tooltip={modoFormula ? obtenerParciales(texto) || 'Ingresá una fórmula' : ''}
      formulaValue={valor?.toString()}
      fijo={editandoFormula}
    >
      <TextField
        value={textoVisible}
        onChange={handleChange}
        onFocus={() => setEnfocado(true)}
        onBlur={() => setEnfocado(false)}
        onKeyDown={handleKeyDown}
        label={label}
        size="small"
        error={texto.trim() !== '' && valor === undefined}
        inputRef={inputRef}
        disabled={disabled}
        slotProps={{
          htmlInput: { 'aria-label': ariaLabel },
          inputLabel: { shrink: true },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <ButtonBase
                  aria-label="Modo fórmula"
                  aria-pressed={modoFormula}
                  title="Modo fórmula (=)"
                  tabIndex={-1}
                  disabled={disabled}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={alternarModo}
                  sx={botonFormulaSx}
                >
                  =
                </ButtonBase>
              </InputAdornment>
            ),
          },
        }}
      />
    </MontoTooltip>
  );
};

export { MontoFormula };
