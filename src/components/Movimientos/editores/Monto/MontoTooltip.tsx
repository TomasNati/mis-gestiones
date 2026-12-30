import { transformNumberToCurrenty } from '@/lib/helpers';
import { Tooltip } from '@mui/material';
import React, { useState } from 'react';

interface MontoTooltipProps {
  tooltip: string;
  formulaValue?: string;
  fijo?: boolean;
  children: React.ReactElement;
}

const popperFijoSx = {
  zIndex: 1200,
  '&[data-popper-reference-hidden]': { visibility: 'hidden' },
};

export const MontoTooltip: React.FC<MontoTooltipProps> = ({ tooltip, formulaValue, fijo = false, children }) => {
  const [visible, setVisible] = useState(false);
  const valueAsNumber = formulaValue ? parseFloat(formulaValue) : undefined;
  const formatedValue = transformNumberToCurrenty(valueAsNumber);

  return (
    <Tooltip
      open={fijo || visible}
      onOpen={() => setVisible(true)}
      onClose={() => setVisible(false)}
      disableInteractive={fijo}
      slotProps={fijo ? { popper: { sx: popperFijoSx } } : undefined}
      title={
        tooltip?.length > 0 ? (
          <span>
            {tooltip.split('\n').map((line, idx) => (
              <React.Fragment key={idx}>
                {line}
                <br />
              </React.Fragment>
            ))}
            <>
              {'------------------'}
              <br />
              {formatedValue ? `${formatedValue}` : 'No hay resultado'}
            </>
          </span>
        ) : (
          `${formatedValue || ''}`
        )
      }
      arrow
    >
      {children}
    </Tooltip>
  );
};
