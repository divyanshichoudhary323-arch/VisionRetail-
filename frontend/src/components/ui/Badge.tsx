import React from 'react';
import { cn } from '@/utils/cn';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'cyan' | 'amethyst' | 'warning' | 'outline';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  size = 'md',
  children,
  ...props
}) => {
  const variants = {
    default: 'bg-aubergine text-silver border border-aubergine-border',
    cyan: 'bg-cyan/15 text-cyan border border-cyan/40 font-semibold',
    amethyst: 'bg-amethyst/25 text-silver border border-amethyst/50',
    warning: 'bg-marigold-soft text-marigold border border-marigold/40 font-semibold',
    outline: 'bg-transparent text-silver border border-silver/30',
  };

  const sizes = {
    sm: 'text-xs px-2.5 py-0.5 rounded-full',
    md: 'text-sm px-3 py-1 rounded-full',
  };

  return (
    <span
      className={cn('inline-flex items-center gap-1.5 font-medium leading-none select-none', variants[variant], sizes[size], className)}
      {...props}
    >
      {children}
    </span>
  );
};
