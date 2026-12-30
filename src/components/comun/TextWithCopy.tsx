import React, { useState } from 'react';
import { Box, IconButton, SxProps, Tooltip, Typography } from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

const CopyButton = ({
  onClick,
  isCopied,
  isHovering,
}: {
  onClick: () => void;
  isCopied: boolean;
  isHovering: boolean;
}) => (
  <Tooltip title="Copied!" placement="top" open={isCopied}>
    <IconButton
      onClick={onClick}
      size="small"
      aria-label="copy"
      sx={{
        width: 16,
        height: 16,
        minWidth: 0,
        p: 0,
        opacity: isHovering ? 1 : 0,
        pointerEvents: isHovering ? 'auto' : 'none',
        transition: 'opacity 0.12s',
        '& .MuiSvgIcon-root': { fontSize: 12 },
      }}
    >
      {isCopied ? (
        <CheckCircleIcon sx={{ color: 'lightgreen' }} />
      ) : (
        <ContentCopyIcon />
      )}
    </IconButton>
  </Tooltip>
);

interface TextWithCopyProps {
  displayText: string;
  copyText?: string;
  copyButtonAlignment?: 'left' | 'right';
  maxWidth?: number | string;
  displaySx?: SxProps;
  wrap?: boolean;
}

export const TextWithCopy = ({
  displayText,
  copyText,
  copyButtonAlignment = 'left',
  maxWidth = '100%',
  displaySx,
  wrap = false,
}: TextWithCopyProps) => {
  const [isCopied, setIsCopied] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(copyText || displayText);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 1000);
  };

  const iconVisibility = isHovering;

  return (
    <Box
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      sx={{ display: 'inline-flex', alignItems: wrap ? 'flex-start' : 'center', gap: '4px', maxWidth }}
    >
      {copyButtonAlignment === 'left' && (
        <CopyButton onClick={handleCopy} isCopied={isCopied} isHovering={iconVisibility} />
      )}
      <Typography
        variant="body2"
        noWrap={!wrap}
        title={displayText}
        sx={{
          flex: 1,
          minWidth: 0,
          overflow: 'hidden',
          whiteSpace: wrap ? 'normal' : 'nowrap',
          textOverflow: wrap ? 'clip' : 'ellipsis',
          ...displaySx,
        }}
      >
        {displayText}
      </Typography>
      {copyButtonAlignment !== 'left' && (
        <CopyButton onClick={handleCopy} isCopied={isCopied} isHovering={iconVisibility} />
      )}
    </Box>
  );
};
