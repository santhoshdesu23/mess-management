interface AvatarProps {
  name: string;
  src?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({ name, src, size = 'md', className = '' }: AvatarProps) {
  const sizeClasses = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-base',
    xl: 'h-20 w-20 text-xl',
  }[size];

  if (src) {
    return (
      <img
        src={src}
        alt={`${name} profile photo`}
        className={`${sizeClasses} shrink-0 rounded-full object-cover border border-[#E8EBE5] bg-[#EEF3EB] ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={`${name} avatar`}
      className={`${sizeClasses} flex shrink-0 items-center justify-center rounded-full bg-[#E5EFEA] font-semibold text-[#173F35] border border-[#C8DBD1] select-none ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
