import React, { forwardRef } from 'react';
import { cn } from '@/utils/cn';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'accent' | 'warning' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium rounded-lg transition-all focus:outline-none focus-visible:ring-3 focus-visible:ring-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-jet disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.98]';

    const variants = {
      primary:
        'bg-amethyst text-silver hover:bg-amethyst-hover hover:text-white border border-amethyst-light shadow-md shadow-amethyst/30',
      secondary:
        'bg-aubergine text-silver hover:bg-aubergine-hover hover:text-white border border-aubergine-border shadow-sm',
      accent:
        'bg-cyan text-jet font-semibold hover:bg-cyan-hover shadow-md shadow-cyan/25',
      warning:
        'bg-marigold text-jet font-semibold hover:bg-marigold-hover shadow-md shadow-marigold/20',
      outline:
        'bg-transparent text-silver border-2 border-silver/40 hover:border-cyan hover:text-cyan',
      ghost:
        'bg-transparent text-silver hover:bg-aubergine/60 hover:text-white',
    };

    const sizes = {
      sm: 'min-h-[38px] px-3.5 py-1.5 text-sm gap-1.5',
      md: 'min-h-[46px] px-5 py-2.5 text-base gap-2', // meets minimum 44px touch target guidelines
      lg: 'min-h-[54px] px-7 py-3.5 text-lg font-semibold gap-2.5',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        aria-busy={isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-5 h-5 animate-spin text-current" aria-hidden="true" />
        ) : (
          leftIcon
        )}
        <span>{children}</span>
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = 'Button';
