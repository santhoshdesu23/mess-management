import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

interface MoreBackBarProps {
  title: string;
  subtitle?: string;
  onBack: () => void;
  action?: ReactNode;
}

export function MoreBackBar({
  title,
  subtitle,
  onBack,
  action,
}: MoreBackBarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E8EBE5] pb-4">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to More services"
          className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E8EBE5] bg-white text-[#414B44] transition-colors hover:bg-[#EEF3EB] hover:text-[#173F35] cursor-pointer"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h2 className="text-xl font-bold text-[#202923] sm:text-2xl">{title}</h2>
          {subtitle && (
            <p className="mt-0.5 text-sm text-[#6B756E]">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
