import type { CSSProperties } from 'react';

export const tooltipContentStyle: CSSProperties = {
  borderRadius: 12,
  border: '1px solid hsl(var(--border))',
  background: 'hsl(var(--popover))',
  color: 'hsl(var(--popover-foreground))',
  fontSize: 12,
  fontWeight: 600,
  boxShadow: '0 10px 30px -8px hsl(220 42% 16% / 0.16)',
  padding: '8px 12px',
};

export const axisTick = {
  fill: 'hsl(var(--muted-foreground))',
  fontSize: 11,
};
