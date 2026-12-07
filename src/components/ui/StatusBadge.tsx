import type { ReactNode } from 'react';

export type BadgeVariant =
  | 'forest'
  | 'sage'
  | 'success'
  | 'warning'
  | 'error'
  | 'neutral';

interface StatusBadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
}

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  forest: 'bg-[#173F35] text-white border-[#173F35]',
  sage: 'bg-[#EEF3EB] text-[#173F35] border-[#D4E0CD]',
  success: 'bg-[#EAF5EE] text-[#1D6B44] border-[#C6E3D0]',
  warning: 'bg-[#FDF4E3] text-[#9A5B13] border-[#F0D7A7]',
  error: 'bg-[#FCEEEE] text-[#A63A3A] border-[#EFC8C8]',
  neutral: 'bg-[#F3F4F0] text-[#555E58] border-[#E2E5DE]',
};

const DOT_COLORS: Record<BadgeVariant, string> = {
  forest: 'bg-white',
  sage: 'bg-[#173F35]',
  success: 'bg-[#1D6B44]',
  warning: 'bg-[#B9721D]',
  error: 'bg-[#B64242]',
  neutral: 'bg-[#777F79]',
};

export function StatusBadge({
  children,
  variant = 'neutral',
  dot = false,
  className = '',
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 whitespace-nowrap ${VARIANT_STYLES[variant]} ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${DOT_COLORS[variant]}`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
