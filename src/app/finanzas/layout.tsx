'use client';

import { Box } from '@mui/material';
import { ReactNode } from 'react';

const FinanzasLayout = ({ children }: { children: ReactNode }) => {
  return (
    <Box
      sx={{
        background: 'var(--bg-page)',
        height: '100%',
        minHeight: 0,
        overflow: 'hidden',
        color: 'var(--text-primary)',
      }}
    >
      {children}
    </Box>
  );
};

export default FinanzasLayout;
