import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D6DDD1] bg-[#FAFBF7] px-6 py-10 text-center ${className}`}
    >
      <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF3EB] text-[#173F35]">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#202923]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#6B756E]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
