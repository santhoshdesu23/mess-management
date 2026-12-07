import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#173F35] text-white hover:bg-[#12352D] active:bg-[#0E2B24] border border-transparent shadow-xs focus-visible:outline-2 focus-visible:outline-[#173F35]',
  secondary:
    'bg-[#EEF3EB] text-[#173F35] hover:bg-[#E1EADA] active:bg-[#D5E1CD] border border-[#D4E0CD] focus-visible:outline-2 focus-visible:outline-[#173F35]',
  outline:
    'bg-white text-[#202923] hover:bg-[#F7F7F2] active:bg-[#EFEFE8] border border-[#D8DDD3] focus-visible:outline-2 focus-visible:outline-[#173F35]',
  ghost:
    'bg-transparent text-[#414B44] hover:bg-[#EEF3EB]/70 hover:text-[#173F35] border border-transparent focus-visible:outline-2 focus-visible:outline-[#173F35]',
  danger:
    'bg-[#A63A3A] text-white hover:bg-[#8E2F2F] active:bg-[#7A2727] border border-transparent focus-visible:outline-2 focus-visible:outline-[#A63A3A]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs rounded-lg gap-1.5',
  md: 'h-11 px-4 text-sm rounded-xl gap-2',
  lg: 'h-12 px-5 text-sm rounded-xl gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  children,
  disabled,
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-colors duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant]
      } ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 size={16} className="animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && <span className="shrink-0 inline-flex">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!loading && rightIcon && (
        <span className="shrink-0 inline-flex">{rightIcon}</span>
      )}
    </button>
  );
}
