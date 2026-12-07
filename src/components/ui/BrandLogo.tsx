import { UtensilsCrossed } from 'lucide-react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
  showSubtitle?: boolean;
}

export function BrandLogo({
  size = 'md',
  inverted = false,
  showSubtitle = false,
}: BrandLogoProps) {
  const iconBox =
    size === 'lg'
      ? 'h-11 w-11 rounded-xl'
      : size === 'sm'
        ? 'h-8 w-8 rounded-lg'
        : 'h-9 w-9 rounded-xl';

  const iconSize = size === 'lg' ? 22 : size === 'sm' ? 16 : 18;
  const titleClass =
    size === 'lg'
      ? 'text-xl font-bold tracking-tight'
      : size === 'sm'
        ? 'text-base font-bold tracking-tight'
        : 'text-lg font-bold tracking-tight';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconBox} flex shrink-0 items-center justify-center ${
          inverted
            ? 'bg-white/15 text-white ring-1 ring-white/20'
            : 'bg-[#173F35] text-white shadow-xs'
        }`}
        aria-hidden="true"
      >
        <UtensilsCrossed size={iconSize} strokeWidth={2.1} />
      </div>
      <div className="leading-tight">
        <span
          className={`block font-display ${titleClass} ${
            inverted ? 'text-white' : 'text-[#202923]'
          }`}
        >
          Majestic Mess
        </span>
        {showSubtitle && (
          <span
            className={`block text-[11px] font-medium tracking-wide uppercase ${
              inverted ? 'text-[#C2D0BB]' : 'text-[#6B756E]'
            }`}
          >
            Student Portal
          </span>
        )}
      </div>
    </div>
  );
}
