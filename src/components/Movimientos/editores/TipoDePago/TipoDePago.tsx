import { TipoDeMovimientoGasto } from '@/lib/definitions';
import { useState, KeyboardEvent } from 'react';
import LocalAtmIcon from '@mui/icons-material/LocalAtm';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import { Box, IconButton, Tooltip } from '@mui/material';
import * as styles from './TipoDePago.styles';

const TipoDePagoVista = ({ tipoDePago }: { tipoDePago: TipoDeMovimientoGasto }) => {
  return (
    <Box>
      {tipoDePago === TipoDeMovimientoGasto.Efectivo && (
        <Tooltip title="Efectivo" placement="right-start">
          <LocalAtmIcon color="primary" />
        </Tooltip>
      )}
      {tipoDePago === TipoDeMovimientoGasto.Debito && (
        <Tooltip title="Débito" placement="right-start">
          <AccountBalanceIcon color="warning" />
        </Tooltip>
      )}
      {tipoDePago === TipoDeMovimientoGasto.Credito && (
        <Tooltip title="Crédito" placement="right-start">
          <CreditCardIcon color="success" />
        </Tooltip>
      )}
    </Box>
  );
};

const opcionesTipoDePago = [
  { valor: TipoDeMovimientoGasto.Efectivo, nombre: 'Efectivo', atajo: 'E', Icono: LocalAtmIcon },
  { valor: TipoDeMovimientoGasto.Debito, nombre: 'Débito', atajo: 'D', Icono: AccountBalanceIcon },
  { valor: TipoDeMovimientoGasto.Credito, nombre: 'Crédito', atajo: 'C', Icono: CreditCardIcon },
];

const borderDefinitions = [
  { borderStyle: 'none', borderProps: {} },
  {
    borderStyle: 'solid',
    borderProps: {
      border: '1px solid rgba(255, 255, 255, 0.23)',
      borderRadius: '5px',
    },
  },
];

interface TipoDePagoEdicionProps {
  tipoDepagoInicial?: TipoDeMovimientoGasto;
  onTipoDePagoChange: (tipoDePago: TipoDeMovimientoGasto) => void;
  onTabPressed: () => void;
  borderStyle?: 'none' | 'solid';
  segmentado?: boolean;
}

const TipoDePagoEdicion = ({
  tipoDepagoInicial,
  onTipoDePagoChange,
  onTabPressed,
  borderStyle,
  segmentado = false,
}: TipoDePagoEdicionProps) => {
  const [tipoDePago, setTipoDePago] = useState<TipoDeMovimientoGasto | undefined>(tipoDepagoInicial);

  const borderStyles = borderDefinitions.find((border) => border.borderStyle === borderStyle) || borderDefinitions[0];

  const onTipoDePagoModificado = (tipoDePago: TipoDeMovimientoGasto) => {
    setTipoDePago(tipoDePago);
    onTipoDePagoChange(tipoDePago);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key.toLowerCase() === 'e') {
      onTipoDePagoModificado(TipoDeMovimientoGasto.Efectivo);
    } else if (event.key.toLowerCase() === 'd') {
      onTipoDePagoModificado(TipoDeMovimientoGasto.Debito);
    } else if (event.key.toLowerCase() === 'c') {
      onTipoDePagoModificado(TipoDeMovimientoGasto.Credito);
    } else if (event.key === 'Tab') {
      onTabPressed();
    }
  };

  return (
    <Box sx={segmentado ? styles.segmentado : borderStyles.borderProps}>
      {opcionesTipoDePago.map(({ valor, nombre, atajo, Icono }) => {
        const seleccionado = tipoDePago === valor;
        return (
          <IconButton
            key={valor}
            onKeyDown={handleKeyDown}
            color={seleccionado ? 'primary' : 'default'}
            aria-label={nombre}
            aria-pressed={seleccionado}
            title={segmentado ? `${nombre} (${atajo})` : undefined}
            onClick={() => onTipoDePagoModificado(valor)}
            sx={segmentado ? styles.botonSegmentado(valor, seleccionado) : undefined}
          >
            <Icono />
          </IconButton>
        );
      })}
    </Box>
  );
};

export { TipoDePagoEdicion, TipoDePagoVista };
